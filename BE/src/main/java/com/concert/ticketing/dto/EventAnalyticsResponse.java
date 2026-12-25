package com.concert.ticketing.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EventAnalyticsResponse {
    private Long eventId;
    private String eventTitle;
    private BigDecimal totalRevenue;
    private Long totalSuccessfulOrders;
    private Long availableCount;
    private Long lockedCount;
    private Long soldCount;
    private List<TierBreakdown> tierBreakdowns;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TierBreakdown {
        private String ticketType;
        private Long soldTickets;
        private Long totalTickets;
        private BigDecimal revenue;
    }
}