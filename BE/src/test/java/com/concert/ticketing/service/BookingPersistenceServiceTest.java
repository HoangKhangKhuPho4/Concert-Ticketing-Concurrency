package com.concert.ticketing.service;

import com.concert.ticketing.dto.PaymentWebhookRequest;
import com.concert.ticketing.entity.Booking;
import com.concert.ticketing.entity.Event;
import com.concert.ticketing.entity.Payment;
import com.concert.ticketing.entity.Ticket;
import com.concert.ticketing.entity.User;
import com.concert.ticketing.exception.BookingConflictException;
import com.concert.ticketing.repository.BookingRepository;
import com.concert.ticketing.repository.EventRepository;
import com.concert.ticketing.repository.PaymentRepository;
import com.concert.ticketing.repository.TicketRepository;
import com.concert.ticketing.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.kafka.core.KafkaTemplate;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class BookingPersistenceServiceTest {

    private final BookingRepository bookingRepository = mock(BookingRepository.class);
    private final EventRepository eventRepository = mock(EventRepository.class);
    private final PaymentRepository paymentRepository = mock(PaymentRepository.class);
    private final TicketRepository ticketRepository = mock(TicketRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    @SuppressWarnings("unchecked")
    private final KafkaTemplate<String, Object> kafkaTemplate = mock(KafkaTemplate.class);
    private BookingPersistenceService service;

    @BeforeEach
    void setUp() {
        service = new BookingPersistenceService(
                bookingRepository, eventRepository, paymentRepository, ticketRepository, userRepository, kafkaTemplate);
    }

    @Test
    void validPendingPaymentConfirmsBookingExactlyOnce() {
        Payment payment = payment("PENDING");
        Booking booking = payment.getBooking();
        Ticket ticket = ticket(booking, "LOCKED");
        when(paymentRepository.findByIdempotencyKeyForUpdate("payment-key"))
                .thenReturn(Optional.of(payment));
        when(bookingRepository.findByIdForUpdate(booking.getId())).thenReturn(Optional.of(booking));
        when(ticketRepository.findAllByIdForUpdate(List.of(91L))).thenReturn(List.of(ticket));

        var result = service.confirmPayment(
                new PaymentWebhookRequest(booking.getId(), "payment-key", new BigDecimal("2500.00")));

        assertEquals("PAID", result.bookingStatus());
        assertEquals("SUCCESS", result.paymentStatus());
        assertEquals("SOLD", ticket.getAvailabilityStatus());
        verify(ticketRepository).saveAll(List.of(ticket));
    }

    @Test
    void duplicateSuccessfulWebhookDoesNotTouchInventoryAgain() {
        Payment payment = payment("SUCCESS");
        Booking booking = payment.getBooking();
        when(paymentRepository.findByIdempotencyKeyForUpdate("payment-key"))
                .thenReturn(Optional.of(payment));
        when(bookingRepository.findByIdForUpdate(booking.getId())).thenReturn(Optional.of(booking));

        var result = service.confirmPayment(
                new PaymentWebhookRequest(booking.getId(), "payment-key", new BigDecimal("2500.00")));

        assertEquals("PAID", result.bookingStatus());
        assertEquals("SUCCESS", result.paymentStatus());
        verify(ticketRepository, never()).findAllByIdForUpdate(List.of(91L));
    }

    @Test
    void latePaymentConflictsIfAnotherBookingOwnsTheTicket() {
        Payment payment = payment("PENDING");
        Booking expiredBooking = payment.getBooking();
        expiredBooking.setBookingStatus("EXPIRED");
        Booking otherBooking = Booking.builder().id(88L).build();
        Ticket ticket = ticket(otherBooking, "LOCKED");
        when(paymentRepository.findByIdempotencyKeyForUpdate("payment-key"))
                .thenReturn(Optional.of(payment));
        when(bookingRepository.findByIdForUpdate(expiredBooking.getId()))
                .thenReturn(Optional.of(expiredBooking));
        when(ticketRepository.findAllByIdForUpdate(List.of(91L))).thenReturn(List.of(ticket));

        var result = service.confirmPayment(
                new PaymentWebhookRequest(expiredBooking.getId(), "payment-key", new BigDecimal("2500.00")));

        assertEquals("EXPIRED", result.bookingStatus());
        assertEquals("CONFLICT", result.paymentStatus());
        assertEquals(88L, ticket.getBooking().getId());
        assertEquals("LOCKED", ticket.getAvailabilityStatus());
    }

    @Test
    void latePaymentReclaimsAllOriginalTicketsWhenTheyRemainAvailable() {
        Payment payment = payment("PENDING");
        Booking expiredBooking = payment.getBooking();
        expiredBooking.setBookingStatus("EXPIRED");
        Ticket ticket = ticket(null, "AVAILABLE");
        when(paymentRepository.findByIdempotencyKeyForUpdate("payment-key"))
                .thenReturn(Optional.of(payment));
        when(bookingRepository.findByIdForUpdate(expiredBooking.getId()))
                .thenReturn(Optional.of(expiredBooking));
        when(ticketRepository.findAllByIdForUpdate(List.of(91L))).thenReturn(List.of(ticket));

        var result = service.confirmPayment(
                new PaymentWebhookRequest(expiredBooking.getId(), "payment-key", new BigDecimal("2500.00")));

        assertEquals("PAID", result.bookingStatus());
        assertEquals("SUCCESS", result.paymentStatus());
        assertEquals("SOLD", ticket.getAvailabilityStatus());
        assertEquals(expiredBooking.getId(), ticket.getBooking().getId());
    }

    @Test
    void mismatchedPaymentAmountIsRecordedAsConflictWithoutSellingTickets() {
        Payment payment = payment("PENDING");
        Booking booking = payment.getBooking();
        when(paymentRepository.findByIdempotencyKeyForUpdate("payment-key"))
                .thenReturn(Optional.of(payment));
        when(bookingRepository.findByIdForUpdate(booking.getId())).thenReturn(Optional.of(booking));

        var result = service.confirmPayment(
                new PaymentWebhookRequest(booking.getId(), "payment-key", new BigDecimal("2500.01")));

        assertEquals("CONFLICT", result.paymentStatus());
        assertEquals("PENDING_PAYMENT", booking.getBookingStatus());
        assertEquals(new BigDecimal("2500.01"), payment.getAmountPaid());
        assertEquals("CONFLICT", payment.getTransactionStatus());
        verifyNoInteractions(ticketRepository);
    }

    private Payment payment(String status) {
        User user = User.builder().id(7L).build();
        Event event = Event.builder().id(3L).build();
        Booking booking = Booking.builder()
                .id(42L)
                .user(user)
                .event(event)
                .numberOfTickets(1)
                .totalAmount(new BigDecimal("2500.00"))
                .bookingStatus("SUCCESS".equals(status) ? "PAID" : "PENDING_PAYMENT")
                .ticketIds("91")
                .build();
        return Payment.builder()
                .id(10L)
                .booking(booking)
                .amountPaid(new BigDecimal("2500.00"))
                .transactionStatus(status)
                .idempotencyKey("payment-key")
                .build();
    }

    private Ticket ticket(Booking booking, String status) {
        return Ticket.builder()
                .id(91L)
                .booking(booking)
                .availabilityStatus(status)
                .build();
    }
}
