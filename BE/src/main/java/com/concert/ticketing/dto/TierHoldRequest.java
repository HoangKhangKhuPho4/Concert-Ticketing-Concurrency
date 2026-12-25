package com.concert.ticketing.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record TierHoldRequest(
        @NotNull Long eventId,
        @NotBlank String ticketType,
        @Min(1) @Max(4) int quantity
) {
}
