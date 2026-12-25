package com.concert.ticketing.controller;

import com.concert.ticketing.dto.EventInventoryResponse;
import com.concert.ticketing.service.BookingInventoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/events")
@RequiredArgsConstructor
public class BookingInventoryController {

    private final BookingInventoryService bookingInventoryService;

    @GetMapping("/{eventId}/inventory")
    public EventInventoryResponse inventory(@PathVariable Long eventId) {
        return bookingInventoryService.getInventory(eventId);
    }
}
