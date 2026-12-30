package com.concert.ticketing.dto;

import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;

import java.time.LocalDate;

public record UpdateProfileRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 5) @Pattern(regexp = "^\\+[1-9][0-9]{0,3}$") String phoneCountryCode,
        @Size(max = 20) @Pattern(regexp = "^[0-9 ().-]*$") String phoneNumber,
        @Past LocalDate dateOfBirth,
        @Pattern(regexp = "(?i)^(male|female|other)$") String gender,
        @Size(max = 500) @Pattern(regexp = "^https?://.*$", message = "Invalid URL format") String avatarUrl
) {}
