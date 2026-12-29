package com.concert.ticketing.repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public interface BookingSummaryProjection {
    Long getBookingId();
    String getBookingStatus();
    BigDecimal getTotalAmount();
    Integer getNumberOfTickets();
    LocalDateTime getBookingDate();
    LocalDateTime getExpiresAt();
    Long getEventId();
    String getEventTitle();
    String getEventImageUrl();
    LocalDateTime getStartDate();
    String getVenueName();
    String getCity();
}
