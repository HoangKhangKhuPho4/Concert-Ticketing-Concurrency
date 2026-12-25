package com.concert.ticketing.service;

import com.concert.ticketing.dto.EventDiscoveryResponse;
import com.concert.ticketing.dto.EventSessionResponse;
import com.concert.ticketing.dto.EventTicketTiersResponse;
import com.concert.ticketing.dto.RestPage;
import com.concert.ticketing.entity.Event;
import com.concert.ticketing.entity.EventExternalData;
import com.concert.ticketing.entity.EventSession;
import com.concert.ticketing.repository.EventExternalDataRepository;
import com.concert.ticketing.repository.EventRepository;
import com.concert.ticketing.repository.EventSessionRepository;
import com.concert.ticketing.repository.TicketRepository;
import com.concert.ticketing.repository.TicketTierSummary;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EventDiscoveryService {

    private final EventRepository eventRepository;
    private final EventSessionRepository eventSessionRepository;
    private final TicketRepository ticketRepository;
    private final EventExternalDataRepository externalDataRepository;

    @Cacheable(cacheNames = "events", key = "(#keyword ?: '') + '-' + (#category ?: '') + '-' + (#city ?: '') + '-' + (#from ?: '') + '-' + (#to ?: '') + '-' + #sort + '-' + #page + '-' + #size", unless = "#result == null")
    public Page<EventDiscoveryResponse> search(String keyword, String category, String city, LocalDateTime from, LocalDateTime to, String sort, int page, int size) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "'from' must be before or equal to 'to'");
        }
        Specification<Event> specification = visibleEvents().and(matchesKeyword(keyword)).and(matchesCategory(category)).and(matchesCity(city)).and(startsAfter(from)).and(startsBefore(to));
        if ("hot".equalsIgnoreCase(sort)) {
            specification = specification.and((root, query, criteriaBuilder) -> criteriaBuilder.isNotNull(root.get("hotRank")));
        }
        Pageable pageable = PageRequest.of(page, size, sortFor(sort));
        return new RestPage<>(enrich(eventRepository.findAll(specification, pageable)));
    }

    @Cacheable(cacheNames = "events", key = "'featured_' + #limit", unless = "#result == null")
    public List<EventDiscoveryResponse> featured(int limit) {
        Specification<Event> specification = visibleEvents().and((root, query, criteriaBuilder) -> criteriaBuilder.isTrue(root.get("featured")));
        Page<Event> events = eventRepository.findAll(specification, PageRequest.of(0, limit, Sort.by(Sort.Direction.ASC, "startDate")));
        return enrich(events).getContent();
    }

    @Cacheable(cacheNames = "events", key = "'hot_' + #limit", unless = "#result == null")
    public List<EventDiscoveryResponse> hot(int limit) {
        Specification<Event> specification = visibleEvents().and((root, query, criteriaBuilder) -> criteriaBuilder.isNotNull(root.get("hotRank")));
        Page<Event> events = eventRepository.findAll(specification, PageRequest.of(0, limit, Sort.by(Sort.Direction.ASC, "hotRank").and(Sort.by(Sort.Direction.ASC, "startDate"))));
        return enrich(events).getContent();
    }

    @Cacheable(cacheNames = "eventDetail", key = "#eventId", unless = "#result == null")
    public EventDiscoveryResponse getById(Long eventId) {
        // Use findAll with pageable to leverage the EntityGraph defined in Repository
        Specification<Event> spec = visibleEvents().and((root, query, criteriaBuilder) -> criteriaBuilder.equal(root.get("id"), eventId));
        Page<Event> page = eventRepository.findAll(spec, PageRequest.of(0, 1));
        
        if (page.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found");
        }
        return enrich(page).getContent().get(0);
    }

    @Cacheable(cacheNames = "eventSessions", key = "#eventId", unless = "#result == null")
    public List<EventSessionResponse> getSessions(Long eventId) {
        if (!eventRepository.existsById(eventId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found");
        }
        return eventSessionRepository.findByEventIdOrderByStartDateAsc(eventId).stream().map(this::toSessionResponse).toList();
    }

    @Cacheable(cacheNames = "eventTiers", key = "#eventId", unless = "#result == null")
    public EventTicketTiersResponse getTicketTiers(Long eventId) {
        Event event = eventRepository.findById(eventId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));
        List<TicketTierSummary> tiers = ticketRepository.findTierSummaries(List.of(eventId));
        List<EventTicketTiersResponse.TicketTierDetail> tierDetails = new ArrayList<>();
        for (TicketTierSummary tier : tiers) {
            long available = tier.getAvailableQuantity() == null ? 0 : tier.getAvailableQuantity();
            String status = available == 0 ? "SOLD_OUT" : available <= 10 ? "LOW" : "AVAILABLE";
            tierDetails.add(new EventTicketTiersResponse.TicketTierDetail(tier.getName(), tier.getSubtitle(), tier.getPrice(), tier.getTotalQuantity(), available, status));
        }
        return new EventTicketTiersResponse(event.getId(), event.getTitle(), tierDetails);
    }


    private Page<EventDiscoveryResponse> enrich(Page<Event> events) {
        List<Event> content = events.getContent();
        if (content.isEmpty()) return events.map(event -> toResponse(event, List.of(), List.of(), null));
        List<Long> eventIds = content.stream().map(Event::getId).toList();
        Map<Long, List<EventDiscoveryResponse.TicketTierResponse>> tiersByEvent = new HashMap<>();
        for (TicketTierSummary tier : ticketRepository.findTierSummaries(eventIds)) {
            tiersByEvent.computeIfAbsent(tier.getEventId(), ignored -> new ArrayList<>()).add(toTierResponse(tier));
        }
        Map<Long, List<EventSessionResponse>> sessionsByEvent = new HashMap<>();
        for (EventSession session : eventSessionRepository.findByEventIdInOrderByStartDateAsc(eventIds)) {
            sessionsByEvent.computeIfAbsent(session.getEvent().getId(), ignored -> new ArrayList<>()).add(toSessionResponse(session));
        }
        Map<Long, BigDecimal> externalPrices = new HashMap<>();
        for (EventExternalData ext : externalDataRepository.findByEventIdIn(eventIds)) {
            externalPrices.put(ext.getEvent().getId(), ext.getExternalStartingPrice());
        }
        return events.map(event -> toResponse(event, tiersByEvent.getOrDefault(event.getId(), List.of()), sessionsByEvent.getOrDefault(event.getId(), List.of()), externalPrices.get(event.getId())));
    }

    private EventDiscoveryResponse toResponse(Event event, List<EventDiscoveryResponse.TicketTierResponse> tiers, List<EventSessionResponse> sessions, BigDecimal externalStartingPrice) {
        BigDecimal priceFrom = tiers.stream().map(EventDiscoveryResponse.TicketTierResponse::price).min(BigDecimal::compareTo).orElse(externalStartingPrice);
        return new EventDiscoveryResponse(event.getId(), event.getTitle(), event.getDescription(), event.getCategory(), event.getStatus(), event.isFeatured(), event.getHotRank(), event.getImageUrl(), event.getStartDate(), event.getEndDate(), new EventDiscoveryResponse.VenueResponse(event.getVenue().getId(), event.getVenue().getVenueName(), event.getVenue().getAddress(), event.getVenue().getCity(), event.getVenue().getCapacity()), new EventDiscoveryResponse.OrganizerResponse(event.getOrganizer().getId(), event.getOrganizer().getOrganizationName(), event.getOrganizer().getContactEmail(), event.getOrganizer().getPhone()), priceFrom, List.copyOf(event.getLineup()), List.copyOf(tiers), List.copyOf(sessions));
    }

    private EventDiscoveryResponse.TicketTierResponse toTierResponse(TicketTierSummary tier) {
        long available = tier.getAvailableQuantity() == null ? 0 : tier.getAvailableQuantity();
        String status = available == 0 ? "SOLD_OUT" : available <= 10 ? "LOW" : "AVAILABLE";
        return new EventDiscoveryResponse.TicketTierResponse(tier.getId(), tier.getName(), tier.getSubtitle(), tier.getPrice(), tier.getTotalQuantity(), available, status);
    }

    private EventSessionResponse toSessionResponse(EventSession session) {
        return new EventSessionResponse(session.getId(), session.getStartDate(), session.getEndDate(), session.getStatus());
    }

    private Specification<Event> visibleEvents() {
        return (root, query, criteriaBuilder) -> criteriaBuilder.equal(criteriaBuilder.upper(root.get("status")), "UPCOMING");
    }

    private Specification<Event> matchesKeyword(String keyword) {
        if (keyword == null || keyword.isBlank()) return unrestricted();
        String pattern = "%" + keyword.trim().toLowerCase() + "%";
        return (root, query, criteriaBuilder) -> {
            if (query.getResultType() != Long.class && query.getResultType() != long.class) {
                query.distinct(true);
            }
            var venue = root.join("venue", JoinType.LEFT);
            Join<Event, String> lineup = root.join("lineup", JoinType.LEFT);
            return criteriaBuilder.or(
                criteriaBuilder.like(criteriaBuilder.lower(root.get("title")), pattern),
                criteriaBuilder.like(criteriaBuilder.lower(root.get("description")), pattern),
                criteriaBuilder.like(criteriaBuilder.lower(root.get("category")), pattern),
                criteriaBuilder.like(criteriaBuilder.lower(venue.get("venueName")), pattern),
                criteriaBuilder.like(criteriaBuilder.lower(venue.get("address")), pattern),
                criteriaBuilder.like(criteriaBuilder.lower(venue.get("city")), pattern),
                criteriaBuilder.like(criteriaBuilder.lower(lineup), pattern)
            );
        };
    }

    private Specification<Event> matchesCategory(String category) {
        if (category == null || category.isBlank()) return unrestricted();
        return (root, query, criteriaBuilder) -> criteriaBuilder.equal(criteriaBuilder.lower(root.get("category")), category.trim().toLowerCase());
    }

    private Specification<Event> matchesCity(String city) {
        if (city == null || city.isBlank()) return unrestricted();
        return (root, query, criteriaBuilder) -> {
            if (query.getResultType() != Long.class && query.getResultType() != long.class) {
                query.distinct(true);
            }
            return criteriaBuilder.equal(criteriaBuilder.lower(root.join("venue", JoinType.LEFT).get("city")), city.trim().toLowerCase());
        };
    }

    private Specification<Event> startsAfter(LocalDateTime from) {
        return from == null ? unrestricted() : (root, query, criteriaBuilder) -> criteriaBuilder.greaterThanOrEqualTo(root.get("startDate"), from);
    }

    private Specification<Event> startsBefore(LocalDateTime to) {
        return to == null ? unrestricted() : (root, query, criteriaBuilder) -> criteriaBuilder.lessThanOrEqualTo(root.get("startDate"), to);
    }

    private Specification<Event> unrestricted() { return (root, query, criteriaBuilder) -> null; }

    private Sort sortFor(String sort) {
        if (sort == null || sort.isBlank() || sort.equalsIgnoreCase("date")) return Sort.by(Sort.Direction.ASC, "startDate");
        if (sort.equalsIgnoreCase("title")) return Sort.by(Sort.Direction.ASC, "title");
        if (sort.equalsIgnoreCase("hot")) return Sort.by(Sort.Direction.ASC, "hotRank").and(Sort.by(Sort.Direction.ASC, "startDate"));
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "sort must be one of: date, title, hot");
    }
}

