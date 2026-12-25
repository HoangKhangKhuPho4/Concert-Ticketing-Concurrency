package com.concert.ticketing.dto;

import java.math.BigDecimal;
import java.util.List;

public record EventTicketTiersResponse(
        Long eventId,
        String eventTitle,
        List<TicketTierDetail> tiers
) {
    public record TicketTierDetail(
            String ticketType,
            String ticketSubtitle,
            BigDecimal price,
            long totalQuantity,
            long availableQuantity,
            String availabilityStatus
    ) {
    }
}