package com.concert.ticketing.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MyTicketDetailResponse {
    private Long bookingId;
    private Long eventId;
    private String eventTitle;
    private String eventImageUrl;
    private LocalDateTime startDate;
    private String venueName;
    private String venueAddress;
    private String city;
    private String organizerName;
    private String bookingStatus;
    private BigDecimal totalAmount;
    private LocalDateTime bookingDate;
    private List<TicketDetail> tickets;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TicketDetail {
        private Long ticketId;
        private String ticketType;
        private String ticketSubtitle;
        private String seatCode;
        private BigDecimal price;
        private String availabilityStatus;
        private String qrPayload;
    }
}