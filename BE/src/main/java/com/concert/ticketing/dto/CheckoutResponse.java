package com.concert.ticketing.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CheckoutResponse(
        Long bookingId,
        String bookingStatus,
        String paymentStatus,
        BigDecimal amount,
        String idempotencyKey,
        LocalDateTime expiresAt,
        String paymentMode
) {
}
