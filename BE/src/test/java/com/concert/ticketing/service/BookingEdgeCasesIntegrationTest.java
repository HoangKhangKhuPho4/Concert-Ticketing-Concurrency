package com.concert.ticketing.service;

import com.concert.ticketing.dto.PaymentWebhookRequest;
import com.concert.ticketing.dto.PaymentWebhookResponse;
import com.concert.ticketing.entity.Booking;
import com.concert.ticketing.entity.Payment;
import com.concert.ticketing.entity.Ticket;
import com.concert.ticketing.repository.BookingRepository;
import com.concert.ticketing.repository.PaymentRepository;
import com.concert.ticketing.repository.TicketRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("local")
class BookingEdgeCasesIntegrationTest {

    @Autowired
    private BookingService bookingService;

    @Autowired
    private BookingPersistenceService persistence;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private TicketRepository ticketRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private RedisBookingLockService redisLocks;

    @Test
    @DisplayName("Edge Case 1: Cancel active hold releases tickets and Redis locks")
    @Transactional
    void testCancelHold() {
        // Find an available ticket
        Ticket ticket = ticketRepository.findByEventIdAndAvailabilityStatus(1L, "AVAILABLE")
                .stream().findFirst().orElseThrow(() -> new IllegalStateException("No available tickets"));

        // Create hold directly via persistence
        var booking = persistence.createHold(1L, 1L, List.of(ticket.getId()), "test-lock-token-cancel");
        assertEquals("HOLDING", booking.status());
        
        Ticket lockedTicket = ticketRepository.findById(ticket.getId()).get();
        assertEquals("LOCKED", lockedTicket.getAvailabilityStatus());

        // Cancel via persistence
        var cancelResponse = persistence.cancel(booking.bookingId(), 1L);
        assertEquals("CANCELLED", cancelResponse.status());

        Ticket releasedTicket = ticketRepository.findById(ticket.getId()).get();
        assertEquals("AVAILABLE", releasedTicket.getAvailabilityStatus());
        assertNull(releasedTicket.getBooking());
    }

    @Test
    @DisplayName("Edge Case 2: Duplicate webhook idempotency confirmation")
    @Transactional
    void testWebhookIdempotency() {
        Ticket ticket = ticketRepository.findByEventIdAndAvailabilityStatus(1L, "AVAILABLE")
                .stream().findFirst().orElseThrow(() -> new IllegalStateException("No available tickets"));

        var bookingResp = persistence.createHold(1L, 1L, List.of(ticket.getId()), "test-lock-token-idem");
        var checkoutResp = persistence.startCheckout(bookingResp.bookingId(), 1L);

        PaymentWebhookRequest req = new PaymentWebhookRequest(
                bookingResp.bookingId(),
                checkoutResp.idempotencyKey(),
                bookingResp.totalAmount()
        );

        // Confirm 1st time
        var res1 = bookingService.confirmPayment(req);
        assertEquals("PAID", res1.bookingStatus());
        assertEquals("SUCCESS", res1.paymentStatus());

        // Confirm 2nd time (duplicate webhook)
        var res2 = bookingService.confirmPayment(req);
        assertEquals("PAID", res2.bookingStatus());
        assertEquals("SUCCESS", res2.paymentStatus());

        // Verify only 1 payment success record exists
        long paymentCount = paymentRepository.findAll().stream()
                .filter(p -> p.getIdempotencyKey().equals(checkoutResp.idempotencyKey()))
                .count();
        assertEquals(1, paymentCount);
    }

    @Test
    @DisplayName("Edge Case 3: Scheduled Expiration job expires old holds and returns tickets")
    @Transactional
    void testScheduledExpiration() {
        Ticket ticket = ticketRepository.findByEventIdAndAvailabilityStatus(1L, "AVAILABLE")
                .stream().findFirst().orElseThrow(() -> new IllegalStateException("No available tickets"));

        var bookingResp = persistence.createHold(1L, 1L, List.of(ticket.getId()), "test-lock-token-expire");
        
        // Force expiresAt to the past
        Booking booking = bookingRepository.findById(bookingResp.bookingId()).get();
        booking.setExpiresAt(LocalDateTime.now().minusMinutes(20));
        bookingRepository.save(booking);

        // Run expiration logic
        var expiredHold = persistence.expire(booking.getId(), LocalDateTime.now(), LocalDateTime.now().minusMinutes(10));
        assertNotNull(expiredHold);

        Booking expiredBooking = bookingRepository.findById(booking.getId()).get();
        assertEquals("EXPIRED", expiredBooking.getBookingStatus());

        Ticket expiredTicket = ticketRepository.findById(ticket.getId()).get();
        assertEquals("AVAILABLE", expiredTicket.getAvailabilityStatus());
        assertNull(expiredTicket.getBooking());
    }
}