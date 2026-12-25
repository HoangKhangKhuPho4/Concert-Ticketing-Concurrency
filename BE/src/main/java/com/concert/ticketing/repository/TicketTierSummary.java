package com.concert.ticketing.repository;

import java.math.BigDecimal;

public interface TicketTierSummary {

    Long getId();

    Long getEventId();

    String getName();

    String getSubtitle();

    BigDecimal getPrice();

    Long getTotalQuantity();

    Long getAvailableQuantity();
}
