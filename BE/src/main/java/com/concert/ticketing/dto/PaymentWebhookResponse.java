package com.concert.ticketing.dto;

public record PaymentWebhookResponse(
        Long bookingId,
        String bookingStatus,
        String paymentStatus
) {
}
