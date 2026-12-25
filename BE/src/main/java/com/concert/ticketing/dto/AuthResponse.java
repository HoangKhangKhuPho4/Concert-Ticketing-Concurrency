package com.concert.ticketing.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import java.time.Instant;

public record AuthResponse(
        String accessToken,
        Instant expiresAt,
        UserResponse user,
        @JsonIgnore String refreshToken
) {}
