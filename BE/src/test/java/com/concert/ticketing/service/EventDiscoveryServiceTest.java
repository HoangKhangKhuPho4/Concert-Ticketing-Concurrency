package com.concert.ticketing.service;

import com.concert.ticketing.dto.EventDiscoveryResponse;
import com.concert.ticketing.dto.EventSessionResponse;
import com.concert.ticketing.dto.EventTicketTiersResponse;
import com.concert.ticketing.entity.Event;
import com.concert.ticketing.entity.EventExternalData;
import com.concert.ticketing.entity.EventSession;
import com.concert.ticketing.entity.Organizer;
import com.concert.ticketing.entity.Venue;
import com.concert.ticketing.repository.EventExternalDataRepository;
import com.concert.ticketing.repository.EventRepository;
import com.concert.ticketing.repository.EventSessionRepository;
import com.concert.ticketing.repository.TicketRepository;
import com.concert.ticketing.repository.TicketTierSummary;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EventDiscoveryServiceTest {

    @Mock
    private EventRepository eventRepository;

    @Mock
    private EventSessionRepository eventSessionRepository;

    @Mock
    private TicketRepository ticketRepository;

    @Mock
    private EventExternalDataRepository externalDataRepository;

    private EventDiscoveryService service;

    @BeforeEach
    void setUp() {
        service = new EventDiscoveryService(eventRepository, eventSessionRepository, ticketRepository, externalDataRepository);
    }

    @Test
    void searchEnrichesEventsWithInventoryAndSessions() {
        Event event = event();
        var pageable = PageRequest.of(0, 12);
        when(eventRepository.findAll(org.mockito.ArgumentMatchers.<Specification<Event>>any(),
                any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(event), pageable, 1));
        TicketTierSummary summary = tierSummary();
        when(ticketRepository.findTierSummaries(List.of(7L))).thenReturn(List.of(summary));
        when(eventSessionRepository.findByEventIdInOrderByStartDateAsc(List.of(7L)))
                .thenReturn(List.of(EventSession.builder()
                        .id(21L)
                        .event(event)
                        .startDate(event.getStartDate())
                        .endDate(event.getEndDate())
                        .status("SCHEDULED")
                        .build()));

        var result = service.search(null, null, null, null, null, "date", 0, 12);

        assertEquals(1, result.getTotalElements());
        var response = result.getContent().get(0);
        assertEquals("Sample Concert", response.title());
        assertEquals(new BigDecimal("1250000.00"), response.priceFrom());
        assertEquals(1, response.tiers().size());
        assertEquals(8, response.tiers().get(0).availableQuantity());
        assertEquals("LOW", response.tiers().get(0).availabilityStatus());
        assertEquals(1, response.sessions().size());
        assertEquals(21L, response.sessions().get(0).id());
    }

    @Test
    void searchRejectsAnInvertedDateRange() {
        LocalDateTime from = LocalDateTime.of(2026, 12, 20, 0, 0);
        LocalDateTime to = LocalDateTime.of(2026, 12, 10, 0, 0);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.search(null, null, null, from, to, "date", 0, 12));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(eventRepository, eventSessionRepository, ticketRepository);
    }

    @Test
    void featuredRequestsOnlyCuratedEvents() {
        var pageable = PageRequest.of(0, 4);
        Event event = event();
        when(eventRepository.findAll(org.mockito.ArgumentMatchers.<Specification<Event>>any(),
                any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(event), pageable, 1));
        when(ticketRepository.findTierSummaries(List.of(7L))).thenReturn(List.of());
        when(eventSessionRepository.findByEventIdInOrderByStartDateAsc(List.of(7L)))
                .thenReturn(List.of());

        var results = service.featured(4);

        assertEquals(1, results.size());
        assertTrue(results.get(0).featured());
        verify(eventRepository).findAll(org.mockito.ArgumentMatchers.<Specification<Event>>any(),
                any(Pageable.class));
    }

    private Event event() {
        return Event.builder()
                .id(7L)
                .title("Sample Concert")
                .description("A sample event for discovery")
                .category("Âm nhạc")
                .status("UPCOMING")
                .featured(true)
                .hotRank(1)
                .imageUrl("https://example.test/concert.jpg")
                .startDate(LocalDateTime.of(2026, 12, 20, 19, 0))
                .endDate(LocalDateTime.of(2026, 12, 20, 22, 0))
                .venue(Venue.builder()
                        .id(3L)
                        .venueName("Concert Hall")
                        .address("Central District")
                        .city("Hà Nội")
                        .capacity(1000)
                        .build())
                .organizer(Organizer.builder()
                        .id(4L)
                        .organizationName("Sample Organizer")
                        .contactEmail("organizer@example.test")
                        .build())
                .lineup(List.of("Sample Artist"))
                .build();
    }

    private TicketTierSummary tierSummary() {
        TicketTierSummary summary = org.mockito.Mockito.mock(TicketTierSummary.class);
        when(summary.getId()).thenReturn(30L);
        when(summary.getEventId()).thenReturn(7L);
        when(summary.getName()).thenReturn("VIP");
        when(summary.getSubtitle()).thenReturn("Near stage");
        when(summary.getPrice()).thenReturn(new BigDecimal("1250000.00"));
        when(summary.getTotalQuantity()).thenReturn(15L);
        when(summary.getAvailableQuantity()).thenReturn(8L);
        return summary;
    }
}
