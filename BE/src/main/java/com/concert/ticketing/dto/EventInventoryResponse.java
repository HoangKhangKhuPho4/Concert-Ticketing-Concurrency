package com.concert.ticketing.dto;

import java.math.BigDecimal;
import java.util.List;

public record EventInventoryResponse(
        Long eventId,
        List<TierInventory> tiers
) {
    public record TierInventory(
            String name,
            String subtitle,
            BigDecimal price,
            long totalQuantity,
            long availableQuantity,
            List<TicketInventoryItem> tickets
    ) {
    }

    public record TicketInventoryItem(
            Long ticketId,
            String seatCode,
            BigDecimal price,
            String status
    ) {
    }
}
