package com.concert.ticketing.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record MockPaymentCompleteRequest(
        @NotNull Long bookingId,
        @NotBlank @Size(max = 64) String idempotencyKey
) {
}
