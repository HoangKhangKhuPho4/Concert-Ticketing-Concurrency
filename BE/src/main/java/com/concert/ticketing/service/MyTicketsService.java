package com.concert.ticketing.service;

import com.concert.ticketing.dto.MyBookingSummaryResponse;
import com.concert.ticketing.dto.MyTicketDetailResponse;
import com.concert.ticketing.entity.Booking;
import com.concert.ticketing.entity.Ticket;
import com.concert.ticketing.entity.User;
import com.concert.ticketing.exception.BookingNotFoundException;
import com.concert.ticketing.repository.BookingRepository;
import com.concert.ticketing.repository.TicketRepository;
import com.concert.ticketing.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.Base64;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MyTicketsService {

    private final BookingRepository bookingRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    @Value("${app.qr.secret:ticketflow-rotating-qr-secret-key-2026}")
    private String qrSecret;

    public List<MyBookingSummaryResponse> getMyBookings(String userEmail, String statusFilter) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new BookingNotFoundException("User not found"));

        List<Booking> bookings;
        if ("ALL".equalsIgnoreCase(statusFilter) || statusFilter == null || statusFilter.isBlank()) {
            bookings = bookingRepository.findByUserIdOrderByBookingDateDesc(user.getId());
        } else {
            String upperFilter = statusFilter.toUpperCase();
            switch (upperFilter) {
                case "PENDING":
                    bookings = bookingRepository.findByUserIdAndBookingStatusInOrderByBookingDateDesc(
                            user.getId(), List.of("HOLDING", "PENDING_PAYMENT"));
                    break;
                case "EXPIRED":
                    bookings = bookingRepository.findByUserIdAndBookingStatusInOrderByBookingDateDesc(
                            user.getId(), List.of("EXPIRED", "CANCELLED"));
                    break;
                default:
                    bookings = bookingRepository.findByUserIdAndBookingStatusOrderByBookingDateDesc(
                            user.getId(), upperFilter);
                    break;
            }
        }

        return bookings.stream().map(this::toBookingSummary).collect(Collectors.toList());
    }

    public MyTicketDetailResponse getBookingTickets(String userEmail, Long bookingId) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new BookingNotFoundException("User not found"));

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found"));

        if (!booking.getUser().getId().equals(user.getId())) {
            throw new BookingNotFoundException("Booking not found");
        }

        List<Ticket> tickets = ticketRepository.findByBookingId(bookingId);
        
        List<MyTicketDetailResponse.TicketDetail> ticketDetails = tickets.stream()
                .map(ticket -> buildTicketDetail(ticket, booking))
                .collect(Collectors.toList());

        return MyTicketDetailResponse.builder()
                .bookingId(booking.getId())
                .eventId(booking.getEvent().getId())
                .eventTitle(booking.getEvent().getTitle())
                .eventImageUrl(booking.getEvent().getImageUrl())
                .startDate(booking.getEvent().getStartDate())
                .venueName(booking.getEvent().getVenue().getVenueName())
                .venueAddress(booking.getEvent().getVenue().getAddress())
                .city(booking.getEvent().getVenue().getCity())
                .organizerName(booking.getEvent().getOrganizer().getOrganizationName())
                .bookingStatus(booking.getBookingStatus())
                .totalAmount(booking.getTotalAmount())
                .bookingDate(booking.getBookingDate())
                .tickets(ticketDetails)
                .build();
    }

    private MyBookingSummaryResponse toBookingSummary(Booking booking) {
        return MyBookingSummaryResponse.builder()
                .bookingId(booking.getId())
                .eventId(booking.getEvent().getId())
                .eventTitle(booking.getEvent().getTitle())
                .eventImageUrl(booking.getEvent().getImageUrl())
                .startDate(booking.getEvent().getStartDate())
                .venueName(booking.getEvent().getVenue().getVenueName())
                .city(booking.getEvent().getVenue().getCity())
                .numberOfTickets(booking.getNumberOfTickets())
                .totalAmount(booking.getTotalAmount())
                .bookingStatus(booking.getBookingStatus())
                .expiresAt(booking.getExpiresAt())
                .build();
    }

    private MyTicketDetailResponse.TicketDetail buildTicketDetail(Ticket ticket, Booking booking) {
        String qrPayload = null;
        
        if ("PAID".equals(booking.getBookingStatus()) && "SOLD".equals(ticket.getAvailabilityStatus())) {
            qrPayload = generateStaticQrPayload(ticket, booking);
        }

        return MyTicketDetailResponse.TicketDetail.builder()
                .ticketId(ticket.getId())
                .ticketType(ticket.getTicketType())
                .ticketSubtitle(ticket.getTicketSubtitle())
                .seatCode(ticket.getSeatCode())
                .price(ticket.getPrice())
                .availabilityStatus(ticket.getAvailabilityStatus())
                .qrPayload(qrPayload)
                .build();
    }

    private String generateStaticQrPayload(Ticket ticket, Booking booking) {
        String raw = String.format("TICKETFLOW|%d|%d|%s|%d",
                ticket.getId(),
                booking.getEvent().getId(),
                ticket.getSeatCode() != null ? ticket.getSeatCode() : "GA",
                booking.getUser().getId());

        String signature = hmacSha256(raw);
        return raw + "|" + signature;
    }

    private String hmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(qrSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Failed to sign ticket QR payload", ex);
        }
    }
}