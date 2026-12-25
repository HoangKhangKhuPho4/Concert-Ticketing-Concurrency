package com.concert.ticketing.integration;

import com.concert.ticketing.dto.EventDiscoveryResponse;
import com.concert.ticketing.dto.EventSessionResponse;
import com.concert.ticketing.dto.EventTicketTiersResponse;
import com.concert.ticketing.entity.Event;
import com.concert.ticketing.repository.EventRepository;
import com.concert.ticketing.repository.EventSessionRepository;
import com.concert.ticketing.repository.TicketRepository;
import com.concert.ticketing.service.EventDiscoveryService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.SpyBean;
import org.springframework.cache.CacheManager;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class EventDiscoveryIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CacheManager cacheManager;

    @Autowired
    private EventDiscoveryService eventDiscoveryService;

    @SpyBean
    private EventRepository eventRepository;

    @SpyBean
    private EventSessionRepository eventSessionRepository;

    @SpyBean
    private TicketRepository ticketRepository;

    private Long existingEventId;

    @BeforeEach
    void setup() {
        cacheManager.getCacheNames().forEach(name -> cacheManager.getCache(name).clear());
        
        Optional<Event> event = eventRepository.findById(300001L);
        if (event.isPresent() && "UPCOMING".equals(event.get().getStatus())) {
            existingEventId = 300001L;
        } else {
            existingEventId = eventRepository.findAll().stream()
                .filter(e -> "UPCOMING".equals(e.getStatus()))
                .findFirst()
                .map(Event::getId)
                .orElse(300001L);
        }
    }

    @Test
    @DisplayName("GET /api/v1/events - should return 200 with page structure")
    void searchEvents_ShouldReturnPage() throws Exception {
        mockMvc.perform(get("/api/v1/events")
                .param("page", "0")
                .param("size", "12")
                .param("sort", "date"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON))
            .andExpect(jsonPath("$.content").isArray())
            .andExpect(jsonPath("$.page.totalElements").exists())
            .andExpect(jsonPath("$.page.totalPages").exists())
            .andExpect(jsonPath("$.page.number").value(0))
            .andExpect(jsonPath("$.page.size").value(12));
    }

    @Test
    @DisplayName("GET /api/v1/events - should filter by keyword (case-insensitive)")
    void searchEvents_WithKeyword_ShouldFilter() throws Exception {
        mockMvc.perform(get("/api/v1/events")
                .param("keyword", "anh trai")
                .param("page", "0")
                .param("size", "12"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content").isArray())
            .andExpect(jsonPath("$.content[*].title").value(org.hamcrest.Matchers.everyItem(
                org.hamcrest.Matchers.containsStringIgnoringCase("Anh Trai"))));
    }
}