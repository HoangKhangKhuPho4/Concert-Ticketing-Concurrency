package com.concert.ticketing.repository;

import com.concert.ticketing.entity.EventExternalData;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface EventExternalDataRepository extends JpaRepository<EventExternalData, String> {

    @Query("SELECT e FROM EventExternalData e WHERE e.event.id = :eventId")
    Optional<EventExternalData> findByEventId(@Param("eventId") Long eventId);

    List<EventExternalData> findByEventIdIn(List<Long> eventIds);

    @Query("SELECT e.externalStartingPrice FROM EventExternalData e WHERE e.event.id = :eventId")
    Optional<java.math.BigDecimal> findExternalStartingPriceByEventId(@Param("eventId") Long eventId);
}
