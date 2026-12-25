package com.concert.ticketing.service;

import com.concert.ticketing.entity.Ticket;
import com.concert.ticketing.exception.BookingConflictException;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class OrphanSeatAndBestAvailableTest {

    private final OrphanSeatValidator validator = new OrphanSeatValidator();
    private final BestAvailableSeatSelector selector = new BestAvailableSeatSelector(validator);

    private Ticket seat(Long id, String row, int number, String status) {
        return Ticket.builder()
                .id(id)
                .rowLabel(row)
                .seatNumber(number)
                .seatCode(row + number)
                .inventoryMode("RESERVED")
                .availabilityStatus(status)
                .build();
    }

    @Test
    void rejectsSelectionThatLeavesSingleOrphanSeat() {
        List<Ticket> rowD = List.of(
                seat(1L, "D", 10, "AVAILABLE"),
                seat(2L, "D", 11, "AVAILABLE"),
                seat(3L, "D", 12, "AVAILABLE"),
                seat(4L, "D", 13, "SOLD")
        );

        // Selecting D11 leaves D10 isolated (left=aisle, right=D11 locked) while D12 is also available
        assertThrows(BookingConflictException.class,
                () -> validator.validateNoOrphanSeats(rowD, Set.of(2L)));
    }

    @Test
    void allowsSelectionWhenOnlyOneSeatRemainsInRow() {
        List<Ticket> rowD = List.of(
                seat(1L, "D", 10, "AVAILABLE"),
                seat(2L, "D", 11, "AVAILABLE"),
                seat(3L, "D", 12, "SOLD")
        );

        // Selecting D11 leaves only 1 available seat in the entire row (D10) -> allowed exception
        assertDoesNotThrow(() -> validator.validateNoOrphanSeats(rowD, Set.of(2L)));
    }

    @Test
    void bestAvailableSelectsContiguousNonOrphanSeats() {
        List<Ticket> rowD = List.of(
                seat(1L, "D", 10, "AVAILABLE"),
                seat(2L, "D", 11, "AVAILABLE"),
                seat(3L, "D", 12, "AVAILABLE"),
                seat(4L, "D", 13, "AVAILABLE")
        );

        List<Long> chosen = selector.selectBestSeats(rowD, 2);

        // Picking D10 & D11 leaves D12 & D13 contiguous (no orphan seat)
        assertEquals(List.of(1L, 2L), chosen);
    }
}
