package com.concert.ticketing.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ReserveTicketRequest(
        @NotNull Long eventId,
        @NotEmpty @Size(max = 4) List<@NotNull Long> ticketIds
) {
}
