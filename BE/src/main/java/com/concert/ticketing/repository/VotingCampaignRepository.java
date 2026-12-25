package com.concert.ticketing.repository;

import com.concert.ticketing.entity.VotingCampaign;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface VotingCampaignRepository extends JpaRepository<VotingCampaign, Long> {
    Optional<VotingCampaign> findFirstByStatusOrderByStartsAtDesc(String status);
}