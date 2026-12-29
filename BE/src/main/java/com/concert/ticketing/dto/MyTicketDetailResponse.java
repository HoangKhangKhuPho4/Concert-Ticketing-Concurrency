package com.concert.ticketing.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public record MyTicketDetailResponse(
        Long bookingId,
        Long eventId,
        String eventTitle,
        String eventImageUrl,
        OffsetDateTime startDate,
        String venueName,
        String venueAddress,
        String city,
        String organizerName,
        String bookingStatus,
        BigDecimal totalAmount,
        OffsetDateTime bookingDate,
        OffsetDateTime expiresAt,
        List<TicketDetail> tickets
) {
    public record TicketDetail(
            Long ticketId,
            String ticketType,
            String ticketSubtitle,
            String seatCode,
            BigDecimal price,
            String availabilityStatus,
            String qrPayload
    ) {}
}
