package com.concert.ticketing.controller;

import com.concert.ticketing.dto.BatchGenerateTicketsRequest;
import com.concert.ticketing.dto.CreateEventRequest;
import com.concert.ticketing.dto.EventAnalyticsResponse;
import com.concert.ticketing.dto.EventDiscoveryResponse;
import com.concert.ticketing.service.AdminEventService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin/events")
@RequiredArgsConstructor
@PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ORGANIZER')")
public class AdminEventController {

    private final AdminEventService adminEventService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EventDiscoveryResponse createEvent(@Valid @RequestBody CreateEventRequest request) {
        return adminEventService.createEvent(request);
    }

    @PostMapping("/{eventId}/tickets/batch-generate")
    public Map<String, Object> batchGenerateTickets(
            @PathVariable Long eventId,
            @Valid @RequestBody BatchGenerateTicketsRequest request) {
        int count = adminEventService.batchGenerateTickets(eventId, request);
        return Map.of(
                "eventId", eventId,
                "generatedCount", count,
                "message", "Successfully generated " + count + " tickets"
        );
    }

    @GetMapping("/{eventId}/analytics")
    public EventAnalyticsResponse getAnalytics(@PathVariable Long eventId) {
        return adminEventService.getAnalytics(eventId);
    }
}