package com.concert.ticketing.service;

import com.concert.ticketing.entity.Ticket;
import com.concert.ticketing.exception.BookingConflictException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Selects the best available seats (AF-01) for a reserved-seating tier,
 * preferring contiguous seats in earlier rows without creating orphan seats.
 */
@Component
@RequiredArgsConstructor
public class BestAvailableSeatSelector {

    private final OrphanSeatValidator orphanSeatValidator;

    public List<Long> selectBestSeats(List<Ticket> tierTickets, int quantity) {
        if (quantity < 1 || quantity > 4) {
            throw new BookingConflictException("Choose between one and four tickets");
        }

        List<Ticket> available = tierTickets.stream()
                .filter(t -> "AVAILABLE".equals(t.getAvailabilityStatus()))
                .toList();
        if (available.size() < quantity) {
            throw new BookingConflictException("Not enough available seats in this tier");
        }

        Map<String, List<Ticket>> byRow = tierTickets.stream()
                .filter(t -> t.getRowLabel() != null && t.getSeatNumber() != null)
                .collect(Collectors.groupingBy(Ticket::getRowLabel));

        List<String> sortedRows = byRow.keySet().stream().sorted().toList();
        for (String rowLabel : sortedRows) {
            List<Ticket> row = byRow.get(rowLabel).stream()
                    .sorted(Comparator.comparingInt(Ticket::getSeatNumber))
                    .toList();

            for (int i = 0; i <= row.size() - quantity; i++) {
                List<Ticket> window = row.subList(i, i + quantity);
                if (isContiguousAvailable(window)) {
                    Set<Long> candidateIds = window.stream()
                            .map(Ticket::getId)
                            .collect(Collectors.toSet());
                    try {
                        orphanSeatValidator.validateNoOrphanSeats(row, candidateIds);
                        return window.stream().map(Ticket::getId).sorted().toList();
                    } catch (BookingConflictException ignored) {
                        // Try next contiguous window
                    }
                }
            }
        }

        // Fallback when no contiguous non-orphan block is available
        List<Long> fallback = new ArrayList<>(quantity);
        for (int i = 0; i < quantity; i++) {
            fallback.add(available.get(i).getId());
        }
        return fallback.stream().sorted().toList();
    }

    private boolean isContiguousAvailable(List<Ticket> window) {
        for (int i = 0; i < window.size(); i++) {
            if (!"AVAILABLE".equals(window.get(i).getAvailabilityStatus())) {
                return false;
            }
            if (i > 0 && window.get(i).getSeatNumber() - window.get(i - 1).getSeatNumber() != 1) {
                return false;
            }
        }
        return true;
    }
}
