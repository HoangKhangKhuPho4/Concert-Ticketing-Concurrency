package com.concert.ticketing.dto;

import java.util.List;
import java.util.Locale;

public enum BookingFilterType {
    ALL(null),
    PENDING(List.of("HOLDING", "PENDING_PAYMENT")),
    PAID(List.of("PAID", "SUCCESS")),
    CANCELLED(List.of("CANCELLED", "EXPIRED"));

    private final List<String> statuses;

    BookingFilterType(List<String> statuses) {
        this.statuses = statuses;
    }

    public List<String> toStatuses() {
        return statuses;
    }

    public static BookingFilterType fromParam(String raw) {
        if (raw == null || raw.isBlank()) {
            return ALL;
        }
        String normalized = raw.trim().toUpperCase(Locale.ROOT);
        if ("EXPIRED".equals(normalized)) {
            return CANCELLED;
        }
        return switch (normalized) {
            case "ALL" -> ALL;
            case "PENDING" -> PENDING;
            case "PAID" -> PAID;
            case "CANCELLED" -> CANCELLED;
            default -> throw new IllegalArgumentException("Unsupported booking filter: " + raw);
        };
    }
}
