package com.concert.ticketing.config;

import com.concert.ticketing.dto.EventDiscoveryResponse;
import com.concert.ticketing.service.EventDiscoveryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Component
@RequiredArgsConstructor
@Slf4j
public class CacheWarmingJob {

    private final EventDiscoveryService eventDiscoveryService;

    @Async
    @EventListener(ApplicationReadyEvent.class)
    public void onApplicationReady() {
        log.info("Application ready - triggering async cache warming...");
        warmCriticalCaches();
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onCacheWarmupRequested(CacheWarmupRequestedEvent event) {
        log.info("Cache warmup requested (reason={}) - refreshing critical caches...", event.reason());
        warmCriticalCaches();
    }

    // Run every 5 minutes to keep hot events cached
    @Scheduled(fixedRate = 300000)
    public void warmCriticalCaches() {
        log.debug("Starting cache warming...");

        try {
            // 1. Warm Featured Events (Banner on Homepage) - Limit 4 & 10
            List<EventDiscoveryResponse> featured = eventDiscoveryService.featured(4);
            eventDiscoveryService.featured(10);

            // 2. Warm Hot Events (Trending section) - Limit 4, 8 & 10
            eventDiscoveryService.hot(4);
            List<EventDiscoveryResponse> hot = eventDiscoveryService.hot(8);
            eventDiscoveryService.hot(10);

            // 3. Warm Event Detail, Sessions, and Ticket Tiers for top hot & featured events
            Set<Long> priorityEventIds = new LinkedHashSet<>();
            featured.stream().map(EventDiscoveryResponse::id).forEach(priorityEventIds::add);
            hot.stream().map(EventDiscoveryResponse::id).forEach(priorityEventIds::add);

            for (Long eventId : priorityEventIds) {
                try {
                    eventDiscoveryService.getById(eventId);
                    eventDiscoveryService.getSessions(eventId);
                    eventDiscoveryService.getTicketTiers(eventId);
                } catch (Exception ex) {
                    log.debug("Skipped warming detail for event {}: {}", eventId, ex.getMessage());
                }
            }

            // 4. Warm Search with common filter combinations
            eventDiscoveryService.search(null, null, null, null, null, "date", 0, 12);
            eventDiscoveryService.search(null, "Âm nhạc", null, null, null, "date", 0, 12);
            eventDiscoveryService.search(null, null, "TP. Hồ Chí Minh", null, null, "date", 0, 12);
            eventDiscoveryService.search(null, "Âm nhạc", "TP. Hồ Chí Minh", null, null, "date", 0, 12);
            eventDiscoveryService.search(null, null, null, null, null, "hot", 0, 12);
            log.debug("Cache warming completed for {} priority events", priorityEventIds.size());
        } catch (Exception e) {
            log.warn("Cache warming encountered error (non-fatal): {}", e.getMessage());
        }
    }

    @Async
    public void triggerManualWarmup() {
        log.info("Manual cache warming triggered");
        warmCriticalCaches();
    }
}