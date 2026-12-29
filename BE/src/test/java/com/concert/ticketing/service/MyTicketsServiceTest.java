package com.concert.ticketing.service;

import com.concert.ticketing.dto.BookingFilterType;
import com.concert.ticketing.dto.MyBookingSummaryResponse;
import com.concert.ticketing.dto.MyTicketDetailResponse;
import com.concert.ticketing.entity.Booking;
import com.concert.ticketing.entity.Event;
import com.concert.ticketing.entity.Organizer;
import com.concert.ticketing.entity.Ticket;
import com.concert.ticketing.entity.User;
import com.concert.ticketing.entity.Venue;
import com.concert.ticketing.exception.BookingForbiddenException;
import com.concert.ticketing.repository.BookingRepository;
import com.concert.ticketing.repository.BookingSummaryProjection;
import com.concert.ticketing.repository.TicketRepository;
import com.concert.ticketing.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MyTicketsServiceTest {

    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private TicketRepository ticketRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private TicketQrService ticketQrService;

    @InjectMocks
    private MyTicketsService myTicketsService;

    @Test
    void shouldReturnSignedQrPayload_WhenBookingIsPaidAndOwnedByUser() {
        User owner = User.builder().id(10L).email("user10@ticketflow.local").build();
        Booking paidBooking = buildBooking(501L, owner, 1L, "PAID");
        Ticket soldTicket = Ticket.builder()
                .id(9001L).ticketType("VIP").seatCode("VIP-A01")
                .price(new BigDecimal("1850000")).availabilityStatus("SOLD").build();
        Ticket checkedInTicket = Ticket.builder()
                .id(9002L).ticketType("VIP").seatCode("VIP-A02")
                .price(new BigDecimal("1850000")).availabilityStatus("CHECKED_IN").build();

        when(userRepository.findByEmail("user10@ticketflow.local")).thenReturn(Optional.of(owner));
        when(bookingRepository.findById(501L)).thenReturn(Optional.of(paidBooking));
        when(ticketRepository.findByBookingId(501L)).thenReturn(List.of(soldTicket, checkedInTicket));
        when(ticketQrService.sign("TICKETFLOW|9001|1|VIP-A01|10")).thenReturn("sig_1");
        when(ticketQrService.sign("TICKETFLOW|9002|1|VIP-A02|10")).thenReturn("sig_2");

        MyTicketDetailResponse result = myTicketsService.getBookingETickets("user10@ticketflow.local", 501L);

        assertEquals(2, result.tickets().size());
        assertEquals("TICKETFLOW|9001|1|VIP-A01|10|sig_1", result.tickets().get(0).qrPayload());
        assertEquals("TICKETFLOW|9002|1|VIP-A02|10|sig_2", result.tickets().get(1).qrPayload());
        assertEquals(ZoneOffset.ofHours(7), result.bookingDate().getOffset());
    }

    @Test
    void shouldReturnNullQrPayload_WhenBookingIsPendingPayment() {
        User owner = User.builder().id(10L).email("user10@ticketflow.local").build();
        Booking pendingBooking = buildBooking(502L, owner, 1L, "PENDING_PAYMENT");
        Ticket lockedTicket = Ticket.builder()
                .id(9003L).ticketType("GA").seatCode("GA-05")
                .price(new BigDecimal("800000")).availabilityStatus("LOCKED").build();

        when(userRepository.findByEmail("user10@ticketflow.local")).thenReturn(Optional.of(owner));
        when(bookingRepository.findById(502L)).thenReturn(Optional.of(pendingBooking));
        when(ticketRepository.findByBookingId(502L)).thenReturn(List.of(lockedTicket));

        MyTicketDetailResponse result = myTicketsService.getBookingETickets("user10@ticketflow.local", 502L);

        assertEquals(1, result.tickets().size());
        assertNull(result.tickets().get(0).qrPayload());
    }

    @Test
    void shouldThrowForbiddenException_WhenUserDoesNotOwnBooking() {
        User owner = User.builder().id(10L).email("user10@ticketflow.local").build();
        User attacker = User.builder().id(99L).email("attacker@ticketflow.local").build();
        Booking paidBooking = buildBooking(501L, owner, 1L, "PAID");

        when(userRepository.findByEmail("attacker@ticketflow.local")).thenReturn(Optional.of(attacker));
        when(bookingRepository.findById(501L)).thenReturn(Optional.of(paidBooking));

        assertThrows(BookingForbiddenException.class, () ->
                myTicketsService.getBookingETickets("attacker@ticketflow.local", 501L));
    }

    @Test
    void shouldFetchMyBookingsInSingleQueryWithVietnamOffset() {
        User owner = User.builder().id(10L).email("user10@ticketflow.local").build();
        BookingSummaryProjection row = mock(BookingSummaryProjection.class);
        when(row.getBookingId()).thenReturn(501L);
        when(row.getEventId()).thenReturn(1L);
        when(row.getEventTitle()).thenReturn("Anh Trai Say Hi");
        when(row.getStartDate()).thenReturn(LocalDateTime.of(2026, 12, 14, 19, 30));
        when(row.getVenueName()).thenReturn("Mỹ Đình");
        when(row.getCity()).thenReturn("Hà Nội");
        when(row.getNumberOfTickets()).thenReturn(2);
        when(row.getTotalAmount()).thenReturn(new BigDecimal("3700000"));
        when(row.getBookingStatus()).thenReturn("HOLDING");
        when(row.getExpiresAt()).thenReturn(LocalDateTime.of(2026, 12, 14, 19, 40));

        when(userRepository.findByEmail("user10@ticketflow.local")).thenReturn(Optional.of(owner));
        when(bookingRepository.findBookingSummariesByUser(10L, List.of("HOLDING", "PENDING_PAYMENT")))
                .thenReturn(List.of(row));

        List<MyBookingSummaryResponse> result = myTicketsService.getMyBookings(
                "user10@ticketflow.local", BookingFilterType.PENDING);

        assertEquals(1, result.size());
        assertEquals(ZoneOffset.ofHours(7), result.get(0).expiresAt().getOffset());
        verify(bookingRepository).findBookingSummariesByUser(10L, List.of("HOLDING", "PENDING_PAYMENT"));
    }

    private Booking buildBooking(Long bookingId, User user, Long eventId, String status) {
        Venue venue = Venue.builder().venueName("SVĐ Mỹ Đình").address("Hà Nội").city("Hà Nội").build();
        Organizer organizer = Organizer.builder().organizationName("Vie Channel").build();
        Event event = Event.builder()
                .id(eventId)
                .title("Concert 2026")
                .startDate(LocalDateTime.of(2026, 12, 14, 19, 30))
                .venue(venue)
                .organizer(organizer)
                .build();
        return Booking.builder()
                .id(bookingId)
                .user(user)
                .event(event)
                .bookingStatus(status)
                .totalAmount(new BigDecimal("1850000"))
                .bookingDate(LocalDateTime.of(2026, 12, 10, 10, 0))
                .expiresAt(LocalDateTime.of(2026, 12, 10, 10, 10))
                .build();
    }
}
