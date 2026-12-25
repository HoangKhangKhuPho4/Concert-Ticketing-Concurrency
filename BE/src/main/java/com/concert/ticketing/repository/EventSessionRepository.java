package com.concert.ticketing.repository;

import com.concert.ticketing.entity.EventSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EventSessionRepository extends JpaRepository<EventSession, Long> {

    List<EventSession> findByEventIdOrderByStartDateAsc(Long eventId);

    List<EventSession> findByEventIdInOrderByStartDateAsc(List<Long> eventIds);
}
