package com.concert.ticketing.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record EventDiscoveryResponse(
        Long id,
        String title,
        String description,
        String category,
        String status,
        boolean featured,
        Integer hotRank,
        String imageUrl,
        LocalDateTime startDate,
        LocalDateTime endDate,
        VenueResponse venue,
        OrganizerResponse organizer,
        BigDecimal priceFrom,
        List<String> lineup,
        List<TicketTierResponse> tiers,
        List<EventSessionResponse> sessions
) {

    public record VenueResponse(
            Long id,
            String name,
            String address,
            String city,
            Integer capacity
    ) {
    }

    public record OrganizerResponse(
            Long id,
            String name,
            String contactEmail,
            String phone
    ) {
    }

    public record TicketTierResponse(
            Long id,
            String name,
            String subtitle,
            BigDecimal price,
            long totalQuantity,
            long availableQuantity,
            String availabilityStatus
    ) {
    }
}
