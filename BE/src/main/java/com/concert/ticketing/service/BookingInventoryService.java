package com.concert.ticketing.service;

import com.concert.ticketing.dto.EventInventoryResponse;
import com.concert.ticketing.entity.Event;
import com.concert.ticketing.entity.Ticket;
import com.concert.ticketing.exception.BookingNotFoundException;
import com.concert.ticketing.repository.EventRepository;
import com.concert.ticketing.repository.TicketRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class BookingInventoryService {

        private final EventRepository eventRepository;
        private final TicketRepository ticketRepository;

        @Transactional(readOnly = true)
        public EventInventoryResponse getInventory(Long eventId) {
                Event event = eventRepository.findById(eventId)
                                .orElseThrow(() -> new BookingNotFoundException("Event not found"));
                List<Ticket> tickets = ticketRepository.findByEventIdOrderById(eventId);
                Map<String, List<Ticket>> byTier = new LinkedHashMap<>();
                for (Ticket ticket : tickets) {
                        byTier.computeIfAbsent(ticket.getTicketType(), ignored -> new ArrayList<>()).add(ticket);
                }

                List<EventInventoryResponse.TierInventory> tiers = byTier.entrySet().stream()
                                .map(entry -> {
                                        List<Ticket> tierTickets = entry.getValue();
                                        Ticket first = tierTickets.get(0);
                                        List<EventInventoryResponse.TicketInventoryItem> items = tierTickets.stream()
                                                        .map(ticket -> new EventInventoryResponse.TicketInventoryItem(
                                                                        ticket.getId(),
                                                                        ticket.getSeatCode(),
                                                                        ticket.getPrice(),
                                                                        ticket.getAvailabilityStatus()))
                                                        .toList();
                                        return new EventInventoryResponse.TierInventory(
                                                        entry.getKey(),
                                                        first.getTicketSubtitle(),
                                                        tierTickets.stream().map(Ticket::getPrice)
                                                                        .min(java.math.BigDecimal::compareTo)
                                                                        .orElseThrow(),
                                                        tierTickets.size(),
                                                        tierTickets.stream()
                                                                        .filter(ticket -> "AVAILABLE".equals(
                                                                                        ticket.getAvailabilityStatus()))
                                                                        .count(),
                                                        items);
                                })
                                .toList();
                return new EventInventoryResponse(event.getId(), tiers);
        }
}
