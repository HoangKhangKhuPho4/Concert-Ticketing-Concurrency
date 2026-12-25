package com.concert.ticketing.service;

import com.concert.ticketing.entity.User;
import com.concert.ticketing.entity.UserVote;
import com.concert.ticketing.entity.VotingCampaign;
import com.concert.ticketing.entity.VotingNominee;
import com.concert.ticketing.exception.BookingConflictException;
import com.concert.ticketing.exception.BookingNotFoundException;
import com.concert.ticketing.repository.UserVoteRepository;
import com.concert.ticketing.repository.VotingCampaignRepository;
import com.concert.ticketing.repository.VotingNomineeRepository;
import com.concert.ticketing.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class VotingService {

    private final VotingCampaignRepository campaignRepository;
    private final VotingNomineeRepository nomineeRepository;
    private final UserVoteRepository userVoteRepository;
    private final UserRepository userRepository;
    private final StringRedisTemplate redisTemplate;

    public VotingCampaign getActiveCampaign() {
        return campaignRepository.findFirstByStatusOrderByStartsAtDesc("ACTIVE")
                .orElseThrow(() -> new BookingNotFoundException("No active voting campaign found"));
    }

    public List<Map<String, Object>> getNomineesWithVotes(Long campaignId, String userEmail) {
        List<VotingNominee> nominees = nomineeRepository.findByCampaignIdOrderByVoteCountDesc(campaignId);
        
        long remainingQuota = 5;
        if (userEmail != null) {
            User user = userRepository.findByEmail(userEmail).orElse(null);
            if (user != null) {
                VotingCampaign campaign = campaignRepository.findById(campaignId).orElse(null);
                int dailyLimit = campaign != null ? campaign.getDailyQuotaPerUser() : 5;
                long used = userVoteRepository.countByCampaignIdAndUserIdAndVoteDate(campaignId, user.getId(), LocalDate.now());
                remainingQuota = Math.max(0, dailyLimit - used);
            }
        }

        long finalQuota = remainingQuota;
        return nominees.stream().map(nominee -> {
            String redisKey = "voting:nominee:" + nominee.getId() + ":votes";
            String cachedVotes = redisTemplate.opsForValue().get(redisKey);
            long votes = cachedVotes != null ? Long.parseLong(cachedVotes) : nominee.getVoteCount();

            Map<String, Object> map = new HashMap<>();
            map.put("id", nominee.getId());
            map.put("campaignId", nominee.getCampaign().getId());
            map.put("name", nominee.getName());
            map.put("subtitle", nominee.getSubtitle() != null ? nominee.getSubtitle() : "");
            map.put("category", nominee.getCategory());
            map.put("imageUrl", nominee.getImageUrl() != null ? nominee.getImageUrl() : "");
            map.put("voteCount", votes);
            map.put("remainingQuota", finalQuota);
            return map;
        }).collect(Collectors.toList());
    }

    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> castVote(String userEmail, Long nomineeId) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new BookingNotFoundException("User not found"));
        VotingNominee nominee = nomineeRepository.findById(nomineeId)
                .orElseThrow(() -> new BookingNotFoundException("Nominee not found"));
        VotingCampaign campaign = nominee.getCampaign();

        LocalDate today = LocalDate.now();
        long usedVotes = userVoteRepository.countByCampaignIdAndUserIdAndVoteDate(campaign.getId(), user.getId(), today);
        if (usedVotes >= campaign.getDailyQuotaPerUser()) {
            throw new BookingConflictException("Đã hết lượt bình chọn trong ngày (Quota: " + campaign.getDailyQuotaPerUser() + ")");
        }

        UserVote vote = UserVote.builder()
                .campaign(campaign)
                .nominee(nominee)
                .user(user)
                .voteDate(today)
                .build();
        userVoteRepository.save(vote);

        nominee.setVoteCount(nominee.getVoteCount() + 1);
        nomineeRepository.save(nominee);

        String redisKey = "voting:nominee:" + nomineeId + ":votes";
        redisTemplate.opsForValue().increment(redisKey, 1);

        long remainingQuota = campaign.getDailyQuotaPerUser() - (usedVotes + 1);

        Map<String, Object> result = new HashMap<>();
        result.put("nomineeId", nomineeId);
        result.put("newVoteCount", nominee.getVoteCount());
        result.put("remainingQuota", Math.max(0, remainingQuota));
        return result;
    }
}