package com.concert.ticketing.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record MyBookingSummaryResponse(
        Long bookingId,
        Long eventId,
        String eventTitle,
        String eventImageUrl,
        OffsetDateTime startDate,
        String venueName,
        String city,
        int numberOfTickets,
        BigDecimal totalAmount,
        String bookingStatus,
        OffsetDateTime expiresAt
) {}
