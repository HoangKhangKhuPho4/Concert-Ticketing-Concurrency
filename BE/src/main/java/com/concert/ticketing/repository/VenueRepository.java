package com.concert.ticketing.repository;

import com.concert.ticketing.entity.Venue;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface VenueRepository extends JpaRepository<Venue, Long> {

    Optional<Venue> findByVenueName(String venueName);
}
