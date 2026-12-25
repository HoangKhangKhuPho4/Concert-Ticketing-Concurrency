package com.concert.ticketing.service;

import com.concert.ticketing.dto.PaymentWebhookRequest;
import com.concert.ticketing.dto.PaymentWebhookResponse;
import com.concert.ticketing.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookingServiceExpirationTest {

    @Mock
    private BookingPersistenceService persistence;

    @Mock
    private RedisBookingLockService redisLocks;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PaymentReconciliationService paymentReconciliation;

    @InjectMocks
    private BookingService bookingService;

    @Test
    void expireBookingsSettlesViaQueryDrBeforeExpiring() {
        when(persistence.findExpiredBookingIds(any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(List.of(100L));
        PaymentWebhookRequest reconciled = new PaymentWebhookRequest(
                100L, "idem-qdr", new BigDecimal("3700000.00"));
        when(paymentReconciliation.queryConfirmedPayment(100L))
                .thenReturn(Optional.of(reconciled));
        when(persistence.getWebhookLockContext(100L))
                .thenReturn(new BookingPersistenceService.CheckoutContext(
                        100L, 1L, 2L, "tok-1", LocalDateTime.now(), List.of(10L, 11L), "PENDING_PAYMENT"));
        when(persistence.confirmPayment(reconciled))
                .thenReturn(new PaymentWebhookResponse(100L, "PAID", "SUCCESS"));

        bookingService.expireBookings();

        verify(persistence).confirmPayment(reconciled);
        verify(redisLocks).release(1L, 2L, List.of(10L, 11L), "tok-1");
        verify(persistence, never()).expire(eq(100L), any(), any());
    }

    @Test
    void expireBookingsExpiresAndReleasesLocksWhenUnpaid() {
        when(persistence.findExpiredBookingIds(any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(List.of(101L));
        when(paymentReconciliation.queryConfirmedPayment(101L))
                .thenReturn(Optional.empty());
        when(persistence.expire(eq(101L), any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(new BookingPersistenceService.ExpiredHold(
                        1L, 2L, "tok-2", List.of(12L)));

        bookingService.expireBookings();

        verify(persistence).expire(eq(101L), any(LocalDateTime.class), any(LocalDateTime.class));
        verify(redisLocks).release(1L, 2L, List.of(12L), "tok-2");
    }
}
