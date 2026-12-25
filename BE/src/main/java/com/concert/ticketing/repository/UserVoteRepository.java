package com.concert.ticketing.repository;

import com.concert.ticketing.entity.UserVote;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface UserVoteRepository extends JpaRepository<UserVote, Long> {
    long countByCampaignIdAndUserIdAndVoteDate(Long campaignId, Long userId, LocalDate voteDate);
    List<UserVote> findByCampaignIdAndUserIdAndVoteDate(Long campaignId, Long userId, LocalDate voteDate);
}