package com.concert.ticketing.dto;

import java.time.LocalDate;

public record UserResponse(
        Long id,
        String name,
        String email,
        String phoneCountryCode,
        String phoneNumber,
        LocalDate dateOfBirth,
        String gender,
        String role,
        String avatarUrl
) {}
