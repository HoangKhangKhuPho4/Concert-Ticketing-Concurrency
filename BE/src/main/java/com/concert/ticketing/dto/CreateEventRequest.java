package com.concert.ticketing.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;
import java.util.List;

public record CreateEventRequest(
        @NotNull Long venueId,
        @NotNull Long organizerId,
        @NotBlank String title,
        String description,
        @NotBlank String category,
        @NotNull LocalDateTime startDate,
        @NotNull LocalDateTime endDate,
        String imageUrl,
        Boolean featured,
        List<String> lineup
) {
}