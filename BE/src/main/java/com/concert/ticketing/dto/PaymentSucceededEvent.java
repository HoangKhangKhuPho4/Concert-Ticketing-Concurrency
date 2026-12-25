package com.concert.ticketing.dto;

import java.util.List;

public record PaymentSucceededEvent(
        Long bookingId,
        Long userId,
        Long eventId,
        List<Long> ticketIds) {
}
