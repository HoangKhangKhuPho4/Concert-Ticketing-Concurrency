package com.concert.ticketing.service;

import com.concert.ticketing.entity.Ticket;
import com.concert.ticketing.exception.BookingConflictException;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Validates BR-02 (Orphan Seat Rule) for reserved-seating rows:
 * rejects selections that leave a single isolated AVAILABLE seat between
 * locked/sold seats or an aisle, except when only 1 available seat remains.
 */
@Component
public class OrphanSeatValidator {

    public void validateNoOrphanSeats(List<Ticket> rowCandidates, Set<Long> selectedIds) {
        Map<String, List<Ticket>> byRow = rowCandidates.stream()
                .filter(t -> !"GA".equalsIgnoreCase(t.getInventoryMode()))
                .filter(t -> t.getRowLabel() != null && t.getSeatNumber() != null)
                .collect(Collectors.groupingBy(Ticket::getRowLabel));

        for (List<Ticket> row : byRow.values()) {
            List<Ticket> sorted = row.stream()
                    .sorted(Comparator.comparingInt(Ticket::getSeatNumber))
                    .toList();

            long remainingAvailable = sorted.stream()
                    .filter(t -> "AVAILABLE".equals(t.getAvailabilityStatus())
                            && !selectedIds.contains(t.getId()))
                    .count();

            // Exception: allow if the row has <= 1 remaining available seat or no seats selected here
            boolean touchesRow = sorted.stream().anyMatch(t -> selectedIds.contains(t.getId()));
            if (!touchesRow || remainingAvailable <= 1) {
                continue;
            }

            for (int i = 0; i < sorted.size(); i++) {
                Ticket current = sorted.get(i);
                if (!isAvailableAfterSelection(current, selectedIds)) {
                    continue;
                }
                boolean leftAvailable = i > 0
                        && isContiguous(sorted.get(i - 1), current)
                        && isAvailableAfterSelection(sorted.get(i - 1), selectedIds);
                boolean rightAvailable = i < sorted.size() - 1
                        && isContiguous(current, sorted.get(i + 1))
                        && isAvailableAfterSelection(sorted.get(i + 1), selectedIds);

                if (!leftAvailable && !rightAvailable) {
                    throw new BookingConflictException(
                            "Selection leaves an isolated orphan seat at "
                                    + (current.getSeatCode() != null
                                    ? current.getSeatCode()
                                    : current.getRowLabel() + current.getSeatNumber()));
                }
            }
        }
    }

    private boolean isAvailableAfterSelection(Ticket ticket, Set<Long> selectedIds) {
        return "AVAILABLE".equals(ticket.getAvailabilityStatus())
                && !selectedIds.contains(ticket.getId());
    }

    private boolean isContiguous(Ticket left, Ticket right) {
        return right.getSeatNumber() - left.getSeatNumber() == 1;
    }
}
