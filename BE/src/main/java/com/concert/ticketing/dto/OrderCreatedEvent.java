package com.concert.ticketing.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderCreatedEvent(
        String bookingReference,
        Long userId,
        Long eventId,
        List<Long> ticketIds,
        BigDecimal totalAmount,
        LocalDateTime expiresAt,
        String lockToken) {
}
