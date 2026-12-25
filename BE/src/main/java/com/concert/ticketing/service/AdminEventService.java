package com.concert.ticketing.service;

import com.concert.ticketing.config.CacheWarmupRequestedEvent;
import com.concert.ticketing.dto.BatchGenerateTicketsRequest;
import com.concert.ticketing.dto.CreateEventRequest;
import com.concert.ticketing.dto.EventAnalyticsResponse;
import com.concert.ticketing.dto.EventDiscoveryResponse;
import com.concert.ticketing.entity.Event;
import com.concert.ticketing.entity.EventSession;
import com.concert.ticketing.entity.Organizer;
import com.concert.ticketing.entity.Venue;
import com.concert.ticketing.repository.BookingRepository;
import com.concert.ticketing.repository.EventRepository;
import com.concert.ticketing.repository.EventSessionRepository;
import com.concert.ticketing.repository.OrganizerRepository;
import com.concert.ticketing.repository.TicketRepository;
import com.concert.ticketing.repository.VenueRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminEventService {

    private final EventRepository eventRepository;
    private final VenueRepository venueRepository;
    private final OrganizerRepository organizerRepository;
    private final EventSessionRepository eventSessionRepository;
    private final TicketRepository ticketRepository;
    private final BookingRepository bookingRepository;
    private final EventDiscoveryService eventDiscoveryService;
    private final JdbcTemplate jdbcTemplate;
    private final ApplicationEventPublisher eventPublisher;

    @Transactional
    @CacheEvict(cacheNames = {"events", "eventDetail", "eventTiers", "eventSessions"}, allEntries = true)
    public EventDiscoveryResponse createEvent(CreateEventRequest request) {
        Venue venue = venueRepository.findById(request.venueId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Venue not found"));
        Organizer organizer = organizerRepository.findById(request.organizerId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Organizer not found"));

        if (request.startDate().isAfter(request.endDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start date must be before end date");
        }

        Event event = Event.builder()
                .venue(venue)
                .organizer(organizer)
                .title(request.title().trim())
                .description(request.description())
                .category(request.category().trim())
                .startDate(request.startDate())
                .endDate(request.endDate())
                .status("UPCOMING")
                .imageUrl(request.imageUrl())
                .featured(request.featured() != null ? request.featured() : false)
                .lineup(request.lineup() != null ? new ArrayList<>(request.lineup()) : new ArrayList<>())
                .build();

        event = eventRepository.save(event);

        eventSessionRepository.save(EventSession.builder()
                .event(event)
                .startDate(event.getStartDate())
                .endDate(event.getEndDate())
                .status("SCHEDULED")
                .build());

        eventPublisher.publishEvent(new CacheWarmupRequestedEvent("createEvent:" + event.getId()));
        return eventDiscoveryService.getById(event.getId());
    }

    @Transactional
    @CacheEvict(cacheNames = {"events", "eventDetail", "eventTiers", "eventSessions"}, allEntries = true)
    public int batchGenerateTickets(Long eventId, BatchGenerateTicketsRequest request) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));

        if (request.startNumber() > request.endNumber()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start number must be less than or equal to end number");
        }

        List<Object[]> batchArgs = new ArrayList<>();
        for (int i = request.startNumber(); i <= request.endNumber(); i++) {
            String seatCode = String.format("%s-%03d", request.seatPrefix().trim(), i);
            batchArgs.add(new Object[]{
                    eventId,
                    request.ticketType().trim(),
                    request.ticketSubtitle(),
                    seatCode,
                    "RESERVED",
                    request.price(),
                    "AVAILABLE",
                    0L
            });
        }

        String sql = "INSERT IGNORE INTO tickets (event_id, ticket_type, ticket_subtitle, seat_code, inventory_mode, price, availability_status, version) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
        int[] results = jdbcTemplate.batchUpdate(sql, batchArgs);
        int count = 0;
        for (int res : results) {
            if (res > 0) count++;
        }
        if (count > 0) {
            eventPublisher.publishEvent(new CacheWarmupRequestedEvent("batchGenerateTickets:" + eventId));
        }
        return count;
    }

    @Transactional(readOnly = true)
    public EventAnalyticsResponse getAnalytics(Long eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));

        BigDecimal totalRevenue = bookingRepository.sumPaidRevenueByEventId(eventId);
        if (totalRevenue == null) totalRevenue = BigDecimal.ZERO;

        long totalOrders = bookingRepository.countByEventIdAndBookingStatus(eventId, "PAID");

        long availableCount = ticketRepository.countByEventIdAndAvailabilityStatus(eventId, "AVAILABLE");
        long lockedCount = ticketRepository.countByEventIdAndAvailabilityStatus(eventId, "LOCKED");
        long soldCount = ticketRepository.countByEventIdAndAvailabilityStatus(eventId, "SOLD");

        var summaries = ticketRepository.findTierSummaries(List.of(eventId));
        List<EventAnalyticsResponse.TierBreakdown> breakdowns = new ArrayList<>();
        for (var summary : summaries) {
            long totalQ = summary.getTotalQuantity() != null ? summary.getTotalQuantity() : 0;
            long availableQ = summary.getAvailableQuantity() != null ? summary.getAvailableQuantity() : 0;
            long soldQ = totalQ - availableQ;
            BigDecimal price = summary.getPrice() != null ? summary.getPrice() : BigDecimal.ZERO;
            BigDecimal rev = price.multiply(BigDecimal.valueOf(soldQ));

            breakdowns.add(EventAnalyticsResponse.TierBreakdown.builder()
                    .ticketType(summary.getName())
                    .soldTickets(soldQ)
                    .totalTickets(totalQ)
                    .revenue(rev)
                    .build());
        }

        return EventAnalyticsResponse.builder()
                .eventId(event.getId())
                .eventTitle(event.getTitle())
                .totalRevenue(totalRevenue)
                .totalSuccessfulOrders(totalOrders)
                .availableCount(availableCount)
                .lockedCount(lockedCount)
                .soldCount(soldCount)
                .tierBreakdowns(breakdowns)
                .build();
    }
}