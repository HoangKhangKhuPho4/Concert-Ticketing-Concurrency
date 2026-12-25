package com.concert.ticketing.repository;

import com.concert.ticketing.entity.Event;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.domain.Specification;

import java.util.Optional;

public interface EventRepository extends JpaRepository<Event, Long>, JpaSpecificationExecutor<Event> {

    Optional<Event> findByTitle(String title);

    @Override
    @EntityGraph(attributePaths = {"venue", "organizer", "lineup"})
    Page<Event> findAll(Specification<Event> specification, Pageable pageable);
}
