package com.concert.ticketing.service;

import com.concert.ticketing.dto.BookingFilterType;
import com.concert.ticketing.dto.MyBookingSummaryResponse;
import com.concert.ticketing.dto.MyTicketDetailResponse;
import com.concert.ticketing.entity.Booking;
import com.concert.ticketing.entity.Ticket;
import com.concert.ticketing.entity.User;
import com.concert.ticketing.exception.BookingForbiddenException;
import com.concert.ticketing.exception.BookingNotFoundException;
import com.concert.ticketing.repository.BookingRepository;
import com.concert.ticketing.repository.BookingSummaryProjection;
import com.concert.ticketing.repository.TicketRepository;
import com.concert.ticketing.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MyTicketsService {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final BookingRepository bookingRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final TicketQrService ticketQrService;

    public List<MyBookingSummaryResponse> getMyBookings(String userEmail, BookingFilterType filter) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new BookingNotFoundException("User not found"));

        BookingFilterType resolvedFilter = filter != null ? filter : BookingFilterType.ALL;
        List<BookingSummaryProjection> rows = bookingRepository.findBookingSummariesByUser(
                user.getId(), resolvedFilter.toStatuses());

        return rows.stream()
                .map(this::toBookingSummary)
                .toList();
    }

    public MyTicketDetailResponse getBookingETickets(String userEmail, Long bookingId) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new BookingNotFoundException("User not found"));

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found"));

        if (!booking.getUser().getId().equals(user.getId())) {
            throw new BookingForbiddenException("Bạn không có quyền truy cập đơn hàng này");
        }

        List<Ticket> tickets = ticketRepository.findByBookingId(bookingId);
        List<MyTicketDetailResponse.TicketDetail> ticketDetails = tickets.stream()
                .map(ticket -> buildTicketDetail(ticket, booking, user.getId()))
                .toList();

        return new MyTicketDetailResponse(
                booking.getId(),
                booking.getEvent().getId(),
                booking.getEvent().getTitle(),
                booking.getEvent().getImageUrl(),
                toVietnamOffset(booking.getEvent().getStartDate()),
                booking.getEvent().getVenue().getVenueName(),
                booking.getEvent().getVenue().getAddress(),
                booking.getEvent().getVenue().getCity(),
                booking.getEvent().getOrganizer().getOrganizationName(),
                booking.getBookingStatus(),
                booking.getTotalAmount(),
                toVietnamOffset(booking.getBookingDate()),
                toVietnamOffset(booking.getExpiresAt()),
                ticketDetails);
    }

    private MyBookingSummaryResponse toBookingSummary(BookingSummaryProjection row) {
        return new MyBookingSummaryResponse(
                row.getBookingId(),
                row.getEventId(),
                row.getEventTitle(),
                row.getEventImageUrl(),
                toVietnamOffset(row.getStartDate()),
                row.getVenueName(),
                row.getCity(),
                row.getNumberOfTickets() != null ? row.getNumberOfTickets() : 0,
                row.getTotalAmount(),
                row.getBookingStatus(),
                toVietnamOffset(row.getExpiresAt()));
    }

    private MyTicketDetailResponse.TicketDetail buildTicketDetail(
            Ticket ticket, Booking booking, Long currentUserId) {
        String qrPayload = null;
        if (isTicketEligibleForQr(booking.getBookingStatus(), ticket.getAvailabilityStatus())) {
            String seatCode = ticket.getSeatCode() != null ? ticket.getSeatCode() : "GA";
            String rawData = "TICKETFLOW|"
                    + ticket.getId() + "|"
                    + booking.getEvent().getId() + "|"
                    + seatCode + "|"
                    + currentUserId;
            String signature = ticketQrService.sign(rawData);
            qrPayload = rawData + "|" + signature;
        }

        return new MyTicketDetailResponse.TicketDetail(
                ticket.getId(),
                ticket.getTicketType(),
                ticket.getTicketSubtitle(),
                ticket.getSeatCode(),
                ticket.getPrice(),
                ticket.getAvailabilityStatus(),
                qrPayload);
    }

    private boolean isTicketEligibleForQr(String bookingStatus, String availabilityStatus) {
        return "PAID".equals(bookingStatus)
                && ("SOLD".equals(availabilityStatus) || "CHECKED_IN".equals(availabilityStatus));
    }

    private OffsetDateTime toVietnamOffset(LocalDateTime dateTime) {
        if (dateTime == null) {
            return null;
        }
        return dateTime.atZone(VIETNAM_ZONE).toOffsetDateTime();
    }
}
