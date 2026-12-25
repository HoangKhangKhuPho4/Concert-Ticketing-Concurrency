package com.concert.ticketing.controller;

import com.concert.ticketing.dto.EventDiscoveryResponse;
import com.concert.ticketing.dto.EventSessionResponse;
import com.concert.ticketing.dto.EventTicketTiersResponse;
import com.concert.ticketing.service.EventDiscoveryService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.web.PagedModel;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/v1/events")
@RequiredArgsConstructor
@Validated
public class EventDiscoveryController {

    private final EventDiscoveryService eventDiscoveryService;

    @GetMapping
    public PagedModel<EventDiscoveryResponse> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String city,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to,
            @RequestParam(defaultValue = "date") String sort,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "12") @Min(1) @Max(100) int size) {
        Page<EventDiscoveryResponse> pageResult = eventDiscoveryService.search(keyword, category, city, from, to, sort, page, size);
        return new PagedModel<>(pageResult);
    }

    @GetMapping("/featured")
    public List<EventDiscoveryResponse> featured(
            @RequestParam(defaultValue = "4") @Min(1) @Max(20) int limit) {
        return eventDiscoveryService.featured(limit);
    }

    @GetMapping("/hot")
    public List<EventDiscoveryResponse> hot(
            @RequestParam(defaultValue = "4") @Min(1) @Max(20) int limit) {
        return eventDiscoveryService.hot(limit);
    }

    @GetMapping("/{eventId}")
    public EventDiscoveryResponse getById(@PathVariable Long eventId) {
        return eventDiscoveryService.getById(eventId);
    }

    @GetMapping("/{eventId}/sessions")
    public List<EventSessionResponse> getSessions(@PathVariable Long eventId) {
        return eventDiscoveryService.getSessions(eventId);
    }

    @GetMapping("/{eventId}/ticket-tiers")
    public EventTicketTiersResponse getTicketTiers(@PathVariable Long eventId) {
        return eventDiscoveryService.getTicketTiers(eventId);
    }
}
