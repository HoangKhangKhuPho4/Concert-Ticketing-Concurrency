package com.concert.ticketing.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record BatchGenerateTicketsRequest(
        @NotBlank String ticketType,
        String ticketSubtitle,
        @NotBlank String seatPrefix,
        @NotNull @Min(1) Integer startNumber,
        @NotNull @Min(1) Integer endNumber,
        @NotNull BigDecimal price
) {
}