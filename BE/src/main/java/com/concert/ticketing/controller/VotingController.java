package com.concert.ticketing.controller;

import com.concert.ticketing.entity.VotingCampaign;
import com.concert.ticketing.service.VotingService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/voting")
@RequiredArgsConstructor
public class VotingController {

    private final VotingService votingService;

    @GetMapping("/campaigns/active")
    public Map<String, Object> getActiveCampaign(@AuthenticationPrincipal Jwt jwt) {
        VotingCampaign campaign = votingService.getActiveCampaign();
        String userEmail = jwt != null ? jwt.getSubject() : null;
        List<Map<String, Object>> nominees = votingService.getNomineesWithVotes(campaign.getId(), userEmail);

        return Map.of(
                "campaign", campaign,
                "nominees", nominees
        );
    }

    @PostMapping("/nominees/{nomineeId}/vote")
    public Map<String, Object> vote(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long nomineeId) {
        String userEmail = jwt != null ? jwt.getSubject() : null;
        return votingService.castVote(userEmail, nomineeId);
    }
}