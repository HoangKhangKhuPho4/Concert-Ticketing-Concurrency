package com.concert.ticketing.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record BookingResponse(
        Long bookingId,
        String bookingReference,
        String status,
        BigDecimal totalAmount,
        LocalDateTime expiresAt,
        List<Long> ticketIds
) {
    public BookingResponse(
            Long bookingId,
            String status,
            BigDecimal totalAmount,
            LocalDateTime expiresAt,
            List<Long> ticketIds) {
        this(bookingId, null, status, totalAmount, expiresAt, ticketIds);
    }
}
