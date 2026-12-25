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
public class MyBookingSummaryResponse {
    private Long bookingId;
    private Long eventId;
    private String eventTitle;
    private String eventImageUrl;
    private LocalDateTime startDate;
    private String venueName;
    private String city;
    private Integer numberOfTickets;
    private BigDecimal totalAmount;
    private String bookingStatus;
    private LocalDateTime expiresAt;
}