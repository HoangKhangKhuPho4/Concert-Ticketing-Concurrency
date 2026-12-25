package com.concert.ticketing.service;

import com.concert.ticketing.dto.BookingResponse;
import com.concert.ticketing.dto.CheckoutResponse;
import com.concert.ticketing.dto.PaymentWebhookRequest;
import com.concert.ticketing.dto.PaymentWebhookResponse;
import com.concert.ticketing.entity.Booking;
import com.concert.ticketing.entity.Event;
import com.concert.ticketing.entity.Payment;
import com.concert.ticketing.entity.Ticket;
import com.concert.ticketing.entity.User;
import com.concert.ticketing.exception.BookingConflictException;
import com.concert.ticketing.exception.BookingNotFoundException;
import com.concert.ticketing.repository.BookingRepository;
import com.concert.ticketing.repository.EventRepository;
import com.concert.ticketing.repository.PaymentRepository;
import com.concert.ticketing.repository.TicketRepository;
import com.concert.ticketing.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import com.concert.ticketing.dto.PaymentSucceededEvent;
import org.springframework.kafka.core.KafkaTemplate;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class BookingPersistenceService {

    private static final List<String> ACTIVE_BOOKING_STATUSES =
            List.of("HOLDING", "PENDING_PAYMENT");

    private final BookingRepository bookingRepository;
    private final EventRepository eventRepository;
    private final PaymentRepository paymentRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    public BigDecimal calculateTotalAmount(Long eventId, List<Long> ticketIds) {
        List<Ticket> tickets = ticketRepository.findAllById(ticketIds);
        if (tickets.size() != ticketIds.size()) {
            throw new BookingNotFoundException("One or more tickets were not found");
        }
        BigDecimal total = BigDecimal.ZERO;
        for (Ticket ticket : tickets) {
            if (!ticket.getEvent().getId().equals(eventId)) {
                throw new BookingConflictException("All tickets must belong to the selected event");
            }
            total = total.add(ticket.getPrice());
        }
        return total;
    }

    @Transactional
    public BookingResponse createHold(
            Long userId, Long eventId, List<Long> ticketIds, String lockToken) {
        var existingByToken = bookingRepository.findByLockToken(lockToken);
        if (existingByToken.isPresent()) {
            Booking existing = existingByToken.get();
            List<Ticket> existingTickets = ticketRepository.findByBookingId(existing.getId());
            return toBookingResponse(existing, existingTickets);
        }

        LocalDateTime now = LocalDateTime.now();
        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new BookingNotFoundException("User not found"));
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new BookingNotFoundException("Event not found"));
        if (!"UPCOMING".equals(event.getStatus())) {
            throw new BookingConflictException("Event is not available for booking");
        }

        if (bookingRepository.existsActiveBooking(
                userId, eventId, now, now.minusMinutes(2))) {
            throw new BookingConflictException("You already have an active booking for this event");
        }

        List<Ticket> tickets = ticketRepository.findAllByIdForUpdate(ticketIds);
        if (tickets.size() != ticketIds.size()) {
            throw new BookingNotFoundException("One or more tickets were not found");
        }

        BigDecimal total = BigDecimal.ZERO;
        for (Ticket ticket : tickets) {
            if (!ticket.getEvent().getId().equals(eventId)) {
                throw new BookingConflictException("All tickets must belong to the selected event");
            }
            if (!"AVAILABLE".equals(ticket.getAvailabilityStatus())) {
                throw new BookingConflictException("One or more tickets are no longer available");
            }
            total = total.add(ticket.getPrice());
        }

        LocalDateTime expiresAt = now.plusMinutes(10);
        Booking booking = bookingRepository.save(Booking.builder()
                .user(user)
                .event(event)
                .numberOfTickets(tickets.size())
                .totalAmount(total)
                .bookingStatus("HOLDING")
                .expiresAt(expiresAt)
                .lockToken(lockToken)
                .ticketIds(ticketIds.stream().map(String::valueOf)
                        .collect(java.util.stream.Collectors.joining(",")))
                .build());

        for (Ticket ticket : tickets) {
            ticket.setAvailabilityStatus("LOCKED");
            ticket.setBooking(booking);
        }
        ticketRepository.saveAll(tickets);
        ticketRepository.flush();

        return toBookingResponse(booking, tickets);
    }

    @Transactional(readOnly = true)
    public java.util.Optional<Long> findBookingIdByLockToken(String lockToken) {
        return bookingRepository.findByLockToken(lockToken).map(Booking::getId);
    }

    @Transactional(readOnly = true)
    public CheckoutContext getCheckoutContext(Long bookingId, Long userId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found"));
        verifyOwner(booking, userId);
        boolean holdValid = "HOLDING".equals(booking.getBookingStatus())
                && booking.getExpiresAt() != null
                && booking.getExpiresAt().isAfter(LocalDateTime.now());
        boolean paymentGraceValid = "PENDING_PAYMENT".equals(booking.getBookingStatus())
                && booking.getExpiresAt() != null
                && booking.getExpiresAt().plusMinutes(2).isAfter(LocalDateTime.now());
        if (!holdValid && !paymentGraceValid) {
            throw new BookingConflictException("Booking is no longer available for checkout");
        }
        return toCheckoutContext(booking);
    }

    @Transactional(readOnly = true)
    public CheckoutContext getBookingLockContext(Long bookingId, Long userId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found"));
        verifyOwner(booking, userId);
        if (!ACTIVE_BOOKING_STATUSES.contains(booking.getBookingStatus())
                && !"CANCELLED".equals(booking.getBookingStatus())) {
            throw new BookingConflictException("Booking is no longer active");
        }
        return toCheckoutContext(booking);
    }

    @Transactional(readOnly = true)
    public BookingResponse getBooking(Long bookingId, Long userId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found"));
        verifyOwner(booking, userId);
        return new BookingResponse(
                booking.getId(),
                booking.getBookingStatus(),
                booking.getTotalAmount(),
                booking.getExpiresAt(),
                parseTicketIds(booking));
    }

    private CheckoutContext toCheckoutContext(Booking booking) {
        List<Long> ticketIds = parseTicketIds(booking);
        return new CheckoutContext(
                booking.getId(),
                booking.getEvent().getId(),
                booking.getUser().getId(),
                booking.getLockToken(),
                booking.getExpiresAt(),
                ticketIds,
                booking.getBookingStatus());
    }

    @Transactional
    public CheckoutResponse startCheckout(Long bookingId, Long userId) {
        Booking booking = getBookingForUpdate(bookingId);
        verifyOwner(booking, userId);
        LocalDateTime now = LocalDateTime.now();

        Payment existing = paymentRepository.findFirstByBookingIdOrderByPaymentDateDesc(bookingId)
                .orElse(null);
        if ("PENDING_PAYMENT".equals(booking.getBookingStatus())
                && existing != null
                && "PENDING".equals(existing.getTransactionStatus())) {
            return toCheckoutResponse(booking, existing);
        }

        if (!"HOLDING".equals(booking.getBookingStatus())
                || booking.getExpiresAt() == null
                || !booking.getExpiresAt().isAfter(now)) {
            throw new BookingConflictException("Booking hold has expired");
        }

        booking.setBookingStatus("PENDING_PAYMENT");
        booking.setExpiresAt(now.plusMinutes(5));
        Payment payment = paymentRepository.save(Payment.builder()
                .booking(booking)
                .paymentMethod("MOCK")
                .amountPaid(booking.getTotalAmount())
                .transactionStatus("PENDING")
                .idempotencyKey(UUID.randomUUID().toString())
                .build());
        return toCheckoutResponse(booking, payment);
    }

    @Transactional
    public BookingResponse cancel(Long bookingId, Long userId) {
        Booking booking = getBookingForUpdate(bookingId);
        verifyOwner(booking, userId);
        if ("CANCELLED".equals(booking.getBookingStatus())) {
            return new BookingResponse(
                    booking.getId(), booking.getBookingStatus(), booking.getTotalAmount(),
                    booking.getExpiresAt(), parseTicketIds(booking));
        }
        if (!ACTIVE_BOOKING_STATUSES.contains(booking.getBookingStatus())) {
            throw new BookingConflictException("Only an active booking can be cancelled");
        }

        List<Ticket> tickets = ticketRepository.findAllByIdForUpdate(parseTicketIds(booking));
        if (tickets.size() != booking.getNumberOfTickets()) {
            throw new IllegalStateException("Booking inventory does not match its ticket count");
        }
        for (Ticket ticket : tickets) {
            if (!"LOCKED".equals(ticket.getAvailabilityStatus())
                    || ticket.getBooking() == null
                    || !bookingId.equals(ticket.getBooking().getId())) {
                throw new IllegalStateException("Booking no longer owns all of its tickets");
            }
            ticket.setAvailabilityStatus("AVAILABLE");
            ticket.setBooking(null);
        }
        booking.setBookingStatus("CANCELLED");
        ticketRepository.saveAll(tickets);
        return toBookingResponse(booking, tickets);
    }

    @Transactional
    public PaymentWebhookResponse confirmPayment(PaymentWebhookRequest request) {
        Payment payment = paymentRepository.findByIdempotencyKeyForUpdate(request.idempotencyKey())
                .orElseThrow(() -> new BookingNotFoundException("Payment attempt not found"));
        Booking booking = getBookingForUpdate(payment.getBooking().getId());
        if (!booking.getId().equals(request.bookingId())) {
            throw new BookingConflictException("Payment attempt does not match the booking");
        }
        if ("SUCCESS".equals(payment.getTransactionStatus())
                || "CONFLICT".equals(payment.getTransactionStatus())) {
            return toWebhookResponse(booking, payment);
        }
        if (!"PENDING".equals(payment.getTransactionStatus())) {
            throw new BookingConflictException("Payment attempt is not pending");
        }
        if (booking.getTotalAmount().compareTo(request.amountPaid()) != 0) {
            payment.setAmountPaid(request.amountPaid());
            payment.setTransactionStatus("CONFLICT");
            return toWebhookResponse(booking, payment);
        }

        List<Ticket> tickets = ticketRepository.findAllByIdForUpdate(parseTicketIds(booking));
        if ("PENDING_PAYMENT".equals(booking.getBookingStatus())
                && ticketsStillLockedByBooking(booking, tickets)) {
            settle(booking, tickets, payment, request.amountPaid());
            return toWebhookResponse(booking, payment);
        }

        if ("EXPIRED".equals(booking.getBookingStatus())
                || "CANCELLED".equals(booking.getBookingStatus())) {
            if (tickets.size() == booking.getNumberOfTickets()
                    && tickets.stream().allMatch(t ->
                    "AVAILABLE".equals(t.getAvailabilityStatus()) && t.getBooking() == null)) {
                for (Ticket ticket : tickets) {
                    ticket.setAvailabilityStatus("LOCKED");
                    ticket.setBooking(booking);
                }
                settle(booking, tickets, payment, request.amountPaid());
            } else {
                payment.setTransactionStatus("CONFLICT");
                return toWebhookResponse(booking, payment);
            }
            return toWebhookResponse(booking, payment);
        }

        throw new BookingConflictException("Booking is not eligible for payment confirmation");
    }

    @Transactional
    public ExpiredHold expire(Long bookingId, LocalDateTime now, LocalDateTime paymentCutoff) {
        Booking booking = bookingRepository.findByIdForUpdate(bookingId).orElse(null);
        if (booking == null || booking.getExpiresAt() == null) {
            return null;
        }

        boolean holdExpired = "HOLDING".equals(booking.getBookingStatus())
                && !booking.getExpiresAt().isAfter(now);
        boolean paymentExpired = "PENDING_PAYMENT".equals(booking.getBookingStatus())
                && !booking.getExpiresAt().isAfter(paymentCutoff);
        if (!holdExpired && !paymentExpired) {
            return null;
        }

        List<Ticket> tickets = ticketRepository.findAllByIdForUpdate(parseTicketIds(booking));
        if (tickets.size() != booking.getNumberOfTickets()
                || tickets.stream().anyMatch(t ->
                !"LOCKED".equals(t.getAvailabilityStatus())
                        || t.getBooking() == null
                        || !bookingId.equals(t.getBooking().getId()))) {
            throw new IllegalStateException("Cannot safely expire booking with inconsistent inventory");
        }
        for (Ticket ticket : tickets) {
            ticket.setAvailabilityStatus("AVAILABLE");
            ticket.setBooking(null);
        }
        booking.setBookingStatus("EXPIRED");
        ticketRepository.saveAll(tickets);
        return new ExpiredHold(
                booking.getEvent().getId(),
                booking.getUser().getId(),
                booking.getLockToken(),
                tickets.stream().map(Ticket::getId).sorted().toList());
    }

    @Transactional(readOnly = true)
    public List<Long> findExpiredBookingIds(LocalDateTime now, LocalDateTime paymentCutoff) {
        return bookingRepository.findExpiredIds(now, paymentCutoff, PageRequest.of(0, 100));
    }

    private Booking getBookingForUpdate(Long bookingId) {
        return bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found"));
    }

    private void verifyOwner(Booking booking, Long userId) {
        if (!booking.getUser().getId().equals(userId)) {
            throw new BookingNotFoundException("Booking not found");
        }
    }

    private boolean ticketsStillLockedByBooking(Booking booking, List<Ticket> tickets) {
        return tickets.size() == booking.getNumberOfTickets()
                && tickets.stream().allMatch(t ->
                "LOCKED".equals(t.getAvailabilityStatus())
                        && t.getBooking() != null
                        && booking.getId().equals(t.getBooking().getId()));
    }

    private List<Long> parseTicketIds(Booking booking) {
        if (booking.getTicketIds() == null || booking.getTicketIds().isBlank()) {
            throw new IllegalStateException("Booking does not have its ticket selection recorded");
        }
        try {
            return java.util.Arrays.stream(booking.getTicketIds().split(","))
                    .map(Long::valueOf)
                    .sorted()
                    .toList();
        } catch (NumberFormatException ex) {
            throw new IllegalStateException("Booking has an invalid ticket selection", ex);
        }
    }

    @Transactional(readOnly = true)
    public CheckoutContext getWebhookLockContext(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found"));
        return toCheckoutContext(booking);
    }

    @Transactional(readOnly = true)
    public PaymentWebhookRequest getMockPaymentRequest(
            Long bookingId, Long userId, String idempotencyKey) {
        Payment payment = paymentRepository.findByIdempotencyKey(idempotencyKey)
                .orElseThrow(() -> new BookingNotFoundException("Payment attempt not found"));
        Booking booking = payment.getBooking();
        verifyOwner(booking, userId);
        if (!bookingId.equals(booking.getId())) {
            throw new BookingConflictException("Payment attempt does not match the booking");
        }
        return new PaymentWebhookRequest(bookingId, idempotencyKey, booking.getTotalAmount());
    }

    private void settle(Booking booking, List<Ticket> tickets, Payment payment, BigDecimal amountPaid) {
        booking.setBookingStatus("PAID");
        payment.setAmountPaid(amountPaid);
        payment.setTransactionStatus("SUCCESS");
        for (Ticket ticket : tickets) {
            ticket.setAvailabilityStatus("SOLD");
            ticket.setBooking(booking);
        }
        ticketRepository.saveAll(tickets);
    }

    private BookingResponse toBookingResponse(Booking booking, List<Ticket> tickets) {
        return new BookingResponse(
                booking.getId(),
                booking.getBookingStatus(),
                booking.getTotalAmount(),
                booking.getExpiresAt(),
                tickets.stream().map(Ticket::getId).sorted().toList());
    }

    private CheckoutResponse toCheckoutResponse(Booking booking, Payment payment) {
        return new CheckoutResponse(
                booking.getId(),
                booking.getBookingStatus(),
                payment.getTransactionStatus(),
                booking.getTotalAmount(),
                payment.getIdempotencyKey(),
                booking.getExpiresAt(),
                "MOCK");
    }

    private PaymentWebhookResponse toWebhookResponse(Booking booking, Payment payment) {
        return new PaymentWebhookResponse(
                booking.getId(), booking.getBookingStatus(), payment.getTransactionStatus());
    }

    public record CheckoutContext(
            Long bookingId,
            Long eventId,
            Long userId,
            String lockToken,
            LocalDateTime expiresAt,
            List<Long> ticketIds,
            String status) {
    }

    public record ExpiredHold(
            Long eventId,
            Long userId,
            String lockToken,
            List<Long> ticketIds) {
    }
}
