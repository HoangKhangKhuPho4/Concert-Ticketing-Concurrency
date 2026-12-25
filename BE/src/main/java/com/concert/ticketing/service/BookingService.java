package com.concert.ticketing.service;

import com.concert.ticketing.config.KafkaTopicConfig;
import com.concert.ticketing.dto.BookingResponse;
import com.concert.ticketing.dto.CheckoutResponse;
import com.concert.ticketing.dto.OrderCreatedEvent;
import com.concert.ticketing.dto.PaymentWebhookRequest;
import com.concert.ticketing.dto.PaymentWebhookResponse;
import com.concert.ticketing.dto.ReserveTicketRequest;
import com.concert.ticketing.dto.TierHoldRequest;
import com.concert.ticketing.dto.MockPaymentCompleteRequest;
import com.concert.ticketing.entity.Ticket;
import com.concert.ticketing.entity.User;
import com.concert.ticketing.exception.BookingConflictException;
import com.concert.ticketing.exception.BookingNotFoundException;
import com.concert.ticketing.repository.TicketRepository;
import com.concert.ticketing.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class BookingService {

    private static final long HOLD_TTL_MILLIS = Duration.ofMinutes(10).toMillis();
    private static final long PAYMENT_TTL_MILLIS = Duration.ofMinutes(7).toMillis();

    private final BookingPersistenceService persistence;
    private final RedisBookingLockService redisLocks;
    private final UserRepository userRepository;
    private final TicketRepository ticketRepository;
    private final BestAvailableSeatSelector bestAvailableSelector;
    private final RedisGaInventoryService gaInventory;
    private final PaymentReconciliationService paymentReconciliation;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Value("${app.payment.mock-enabled:false}")
    private boolean mockPaymentEnabled;

    public BookingResponse hold(String authenticatedEmail, ReserveTicketRequest request) {
        User user = userRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() -> new BookingNotFoundException("User not found"));
        List<Long> ticketIds = request.ticketIds().stream().distinct().sorted().toList();
        if (ticketIds.isEmpty() || ticketIds.size() > 4) {
            throw new BookingConflictException("Choose between one and four different tickets");
        }

        String lockToken = UUID.randomUUID().toString();
        if (!redisLocks.acquire(
                request.eventId(), user.getId(), ticketIds, lockToken, HOLD_TTL_MILLIS)) {
            throw new BookingConflictException("One or more tickets are already being held");
        }

        String bookingReference = "BK-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(10);
        BigDecimal totalAmount = persistence.calculateTotalAmount(request.eventId(), ticketIds);

        try {
            OrderCreatedEvent event = new OrderCreatedEvent(
                    bookingReference,
                    user.getId(),
                    request.eventId(),
                    ticketIds,
                    totalAmount,
                    expiresAt,
                    lockToken
            );
            kafkaTemplate.send(
                    KafkaTopicConfig.ORDER_CREATED_TOPIC,
                    String.valueOf(ticketIds.get(0)),
                    event);
            log.info("Published OrderCreatedEvent to topic {} for bookingReference: {} (partitionKey={})",
                    KafkaTopicConfig.ORDER_CREATED_TOPIC, bookingReference, ticketIds.get(0));

            String draftPayload = bookingReference + "|" + user.getId() + "|" + totalAmount + "|" + expiresAt + "|" + lockToken;
            redisLocks.cacheDraftBooking("token:" + lockToken, draftPayload, 30);
            redisLocks.cacheDraftBooking("ref:" + bookingReference, draftPayload, 30);

            Long persistedBookingId = awaitBookingId(lockToken);
            return new BookingResponse(
                    persistedBookingId,
                    bookingReference,
                    "HOLDING",
                    totalAmount,
                    expiresAt,
                    ticketIds
            );
        } catch (RuntimeException ex) {
            try {
                redisLocks.release(request.eventId(), user.getId(), ticketIds, lockToken);
            } catch (RuntimeException cleanupFailure) {
                ex.addSuppressed(cleanupFailure);
                log.error("Failed to release Redis locks after publishing hold event failed", cleanupFailure);
            }
            throw ex;
        }
    }

    /**
     * Holds tickets by tier: uses atomic shared counter for GA tiers or
     * BestAvailableSeatSelector + OrphanSeatValidator for RESERVED seating.
     */
    public BookingResponse holdByTier(String authenticatedEmail, TierHoldRequest request) {
        List<Ticket> tierTickets = ticketRepository
                .findByEventIdAndTicketTypeOrderByRowLabelAscSeatNumberAscIdAsc(
                        request.eventId(), request.ticketType());
        if (tierTickets.isEmpty()) {
            throw new BookingNotFoundException("Ticket tier not found for event");
        }

        boolean isGa = tierTickets.stream()
                .allMatch(t -> "GA".equalsIgnoreCase(t.getInventoryMode()));
        if (isGa) {
            long availableCount = tierTickets.stream()
                    .filter(t -> "AVAILABLE".equals(t.getAvailabilityStatus()))
                    .count();
            gaInventory.initializeCounterIfAbsent(
                    request.eventId(), request.ticketType(), availableCount);
            if (!gaInventory.tryReserve(
                    request.eventId(), request.ticketType(), request.quantity())) {
                throw new BookingConflictException("Not enough GA tickets available");
            }
            try {
                List<Long> gaTicketIds = tierTickets.stream()
                        .filter(t -> "AVAILABLE".equals(t.getAvailabilityStatus()))
                        .limit(request.quantity())
                        .map(Ticket::getId)
                        .toList();
                return hold(authenticatedEmail,
                        new ReserveTicketRequest(request.eventId(), gaTicketIds));
            } catch (RuntimeException ex) {
                gaInventory.release(request.eventId(), request.ticketType(), request.quantity());
                throw ex;
            }
        }

        List<Long> bestSeatIds = bestAvailableSelector.selectBestSeats(
                tierTickets, request.quantity());
        return hold(authenticatedEmail,
                new ReserveTicketRequest(request.eventId(), bestSeatIds));
    }

    public CheckoutResponse checkout(String authenticatedEmail, Long bookingId) {
        User user = userRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() -> new BookingNotFoundException("User not found"));
        BookingPersistenceService.CheckoutContext context =
                persistence.getCheckoutContext(bookingId, user.getId());

        if ("PENDING_PAYMENT".equals(context.status())) {
            return persistence.startCheckout(bookingId, user.getId());
        }
        if (!redisLocks.extend(
                context.eventId(), context.userId(), context.ticketIds(),
                context.lockToken(), PAYMENT_TTL_MILLIS)) {
            throw new BookingConflictException("Booking hold expired before checkout");
        }
        try {
            return persistence.startCheckout(bookingId, user.getId());
        } catch (RuntimeException ex) {
            long remainingMillis = Duration.between(LocalDateTime.now(), context.expiresAt()).toMillis();
            try {
                redisLocks.restoreExpiry(
                        context.eventId(), context.userId(), context.ticketIds(),
                        context.lockToken(), remainingMillis);
            } catch (RuntimeException cleanupFailure) {
                ex.addSuppressed(cleanupFailure);
                log.error("Failed to restore Redis hold expiry after checkout failed", cleanupFailure);
            }
            throw ex;
        }
    }

    public BookingResponse cancel(String authenticatedEmail, Long bookingId) {
        User user = userRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() -> new BookingNotFoundException("User not found"));
        BookingPersistenceService.CheckoutContext context =
                persistence.getBookingLockContext(bookingId, user.getId());
        BookingResponse response = persistence.cancel(bookingId, user.getId());
        redisLocks.release(
                context.eventId(), context.userId(), context.ticketIds(), context.lockToken());
        return response;
    }

    private Long awaitBookingId(String lockToken) {
        for (int attempt = 0; attempt < 25; attempt++) {
            try {
                var found = persistence.findBookingIdByLockToken(lockToken);
                if (found.isPresent()) {
                    return found.get();
                }
                Thread.sleep(40);
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                return null;
            } catch (DataAccessException ex) {
                // MySQL may be temporarily unavailable (chaos/async lag); Kafka retains the event
                return null;
            }
        }
        return null;
    }

    public BookingResponse getBookingByReference(String authenticatedEmail, String bookingReference) {
        User user = userRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() -> new BookingNotFoundException("User not found"));
        String draft = redisLocks.getDraftBooking("ref:" + bookingReference);
        if (draft == null) {
            throw new BookingNotFoundException("Booking reference not found");
        }
        String[] parts = draft.split("\\|");
        if (parts.length < 5 || Long.parseLong(parts[1]) != user.getId()) {
            throw new BookingNotFoundException("Booking reference not found");
        }
        String lockToken = parts[4];
        var persistedId = persistence.findBookingIdByLockToken(lockToken);
        if (persistedId.isPresent()) {
            BookingResponse persisted = persistence.getBooking(persistedId.get(), user.getId());
            return new BookingResponse(
                    persisted.bookingId(),
                    bookingReference,
                    persisted.status(),
                    persisted.totalAmount(),
                    persisted.expiresAt(),
                    persisted.ticketIds());
        }
        return new BookingResponse(
                null,
                bookingReference,
                "HOLDING",
                new BigDecimal(parts[2]),
                LocalDateTime.parse(parts[3]),
                List.of()
        );
    }

    public BookingResponse getBooking(String authenticatedEmail, Long bookingId) {
        User user = userRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() -> new BookingNotFoundException("User not found"));
        try {
            return persistence.getBooking(bookingId, user.getId());
        } catch (BookingNotFoundException ex) {
            String draft = redisLocks.getDraftBooking("id:" + bookingId);
            if (draft != null) {
                String[] parts = draft.split("\\|");
                if (parts.length >= 4 && Long.parseLong(parts[1]) == user.getId()) {
                    return new BookingResponse(
                            bookingId,
                            "HOLDING",
                            new BigDecimal(parts[2]),
                            LocalDateTime.parse(parts[3]),
                            List.of()
                    );
                }
            }
            throw ex;
        }
    }

    public PaymentWebhookResponse confirmPayment(PaymentWebhookRequest request) {
        BookingPersistenceService.CheckoutContext context =
                persistence.getWebhookLockContext(request.bookingId());
        PaymentWebhookResponse response = persistence.confirmPayment(request);
        if ("PAID".equals(response.bookingStatus())
                || "EXPIRED".equals(response.bookingStatus())
                || "CANCELLED".equals(response.bookingStatus())) {
            redisLocks.release(
                    context.eventId(), context.userId(), context.ticketIds(), context.lockToken());
        }
        if ("PAID".equals(response.bookingStatus())) {
            try {
                com.concert.ticketing.dto.PaymentSucceededEvent paidEvent =
                        new com.concert.ticketing.dto.PaymentSucceededEvent(
                                response.bookingId(),
                                context.userId(),
                                context.eventId(),
                                context.ticketIds());
                kafkaTemplate.send(
                        KafkaTopicConfig.PAYMENT_SUCCEEDED_TOPIC,
                        String.valueOf(context.ticketIds().get(0)),
                        paidEvent);
                log.info("Published post-commit PaymentSucceededEvent for bookingId: {}", response.bookingId());
            } catch (RuntimeException ex) {
                log.error("Failed to publish PaymentSucceededEvent for bookingId: {}", response.bookingId(), ex);
            }
        }
        return response;
    }

    @Transactional(rollbackFor = Exception.class)
    public PaymentWebhookResponse completeMockPayment(
            String authenticatedEmail, MockPaymentCompleteRequest request) {
        if (!mockPaymentEnabled) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Mock payment is disabled");
        }
        User user = userRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() -> new BookingNotFoundException("User not found"));
        PaymentWebhookRequest simulatedCallback = persistence.getMockPaymentRequest(
                request.bookingId(), user.getId(), request.idempotencyKey());
        return confirmPayment(simulatedCallback);
    }

    @org.springframework.scheduling.annotation.Scheduled(
            fixedDelayString = "${booking.expiry-scan-ms:10000}")
    public void expireBookings() {
        LocalDateTime now = LocalDateTime.now();
        List<Long> expiredIds = persistence.findExpiredBookingIds(now, now.minusMinutes(2));
        for (Long bookingId : expiredIds) {
            try {
                var reconciled = paymentReconciliation.queryConfirmedPayment(bookingId);
                if (reconciled.isPresent()) {
                    confirmPayment(reconciled.get());
                    continue;
                }
                BookingPersistenceService.ExpiredHold expired =
                        persistence.expire(bookingId, now, now.minusMinutes(2));
                if (expired != null) {
                    redisLocks.release(
                            expired.eventId(),
                            expired.userId(),
                            expired.ticketIds(),
                            expired.lockToken());
                }
            } catch (DataAccessException ex) {
                log.error("Failed to expire booking {}", bookingId, ex);
            }
        }
    }
}
