package com.concert.ticketing.service;

import com.concert.ticketing.dto.BookingResponse;
import com.concert.ticketing.entity.User;
import com.concert.ticketing.repository.TicketRepository;
import com.concert.ticketing.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.kafka.core.KafkaTemplate;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookingServiceReferenceTest {

    @Mock
    private BookingPersistenceService persistence;
    @Mock
    private RedisBookingLockService redisLocks;
    @Mock
    private UserRepository userRepository;
    @Mock
    private TicketRepository ticketRepository;
    @Mock
    private BestAvailableSeatSelector bestAvailableSelector;
    @Mock
    private RedisGaInventoryService gaInventory;
    @Mock
    private PaymentReconciliationService paymentReconciliation;
    @Mock
    private KafkaTemplate<String, Object> kafkaTemplate;

    @InjectMocks
    private BookingService bookingService;

    @Test
    void getBookingByReferenceFallsBackToRedisDraftBeforeDbCommit() {
        User user = User.builder().id(7L).email("buyer@ticketflow.vn").build();
        LocalDateTime expiresAt = LocalDateTime.of(2026, 12, 19, 10, 0);
        when(userRepository.findByEmail("buyer@ticketflow.vn")).thenReturn(Optional.of(user));
        when(redisLocks.getDraftBooking("ref:BK-TEST01"))
                .thenReturn("BK-TEST01|7|1850000.00|" + expiresAt + "|lock-abc");
        when(persistence.findBookingIdByLockToken("lock-abc")).thenReturn(Optional.empty());

        BookingResponse resp = bookingService.getBookingByReference("buyer@ticketflow.vn", "BK-TEST01");

        assertNull(resp.bookingId());
        assertEquals("BK-TEST01", resp.bookingReference());
        assertEquals("HOLDING", resp.status());
        assertEquals(new BigDecimal("1850000.00"), resp.totalAmount());
    }

    @Test
    void getBookingByReferenceReturnsPersistedBookingOnceCommitted() {
        User user = User.builder().id(7L).email("buyer@ticketflow.vn").build();
        LocalDateTime expiresAt = LocalDateTime.of(2026, 12, 19, 10, 0);
        when(userRepository.findByEmail("buyer@ticketflow.vn")).thenReturn(Optional.of(user));
        when(redisLocks.getDraftBooking("ref:BK-TEST02"))
                .thenReturn("BK-TEST02|7|1850000.00|" + expiresAt + "|lock-xyz");
        when(persistence.findBookingIdByLockToken("lock-xyz")).thenReturn(Optional.of(55L));
        when(persistence.getBooking(55L, 7L)).thenReturn(
                new BookingResponse(55L, "HOLDING", new BigDecimal("1850000.00"), expiresAt, List.of(1L)));

        BookingResponse resp = bookingService.getBookingByReference("buyer@ticketflow.vn", "BK-TEST02");

        assertEquals(55L, resp.bookingId());
        assertEquals("BK-TEST02", resp.bookingReference());
        assertEquals(List.of(1L), resp.ticketIds());
    }
}
