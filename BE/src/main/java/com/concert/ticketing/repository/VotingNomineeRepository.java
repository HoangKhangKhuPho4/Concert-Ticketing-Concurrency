package com.concert.ticketing.repository;

import com.concert.ticketing.entity.VotingNominee;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VotingNomineeRepository extends JpaRepository<VotingNominee, Long> {
    List<VotingNominee> findByCampaignIdOrderByVoteCountDesc(Long campaignId);
}