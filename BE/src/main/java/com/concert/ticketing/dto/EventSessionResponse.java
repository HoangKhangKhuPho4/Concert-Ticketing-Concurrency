package com.concert.ticketing.dto;

import java.time.LocalDateTime;

public record EventSessionResponse(
        Long id,
        LocalDateTime startDate,
        LocalDateTime endDate,
        String status
) {
}
