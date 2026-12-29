package com.concert.ticketing.controller;

import com.concert.ticketing.dto.BookingFilterType;
import com.concert.ticketing.dto.MyBookingSummaryResponse;
import com.concert.ticketing.dto.MyTicketDetailResponse;
import com.concert.ticketing.service.MyTicketsService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/my-bookings")
@RequiredArgsConstructor
public class MyTicketsController {

    private final MyTicketsService myTicketsService;

    @GetMapping
    public List<MyBookingSummaryResponse> getMyBookings(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String filter,
            @RequestParam(required = false) String status) {
        BookingFilterType resolvedFilter = BookingFilterType.fromParam(
                filter != null ? filter : status);
        return myTicketsService.getMyBookings(jwt.getSubject(), resolvedFilter);
    }

    @GetMapping("/{bookingId}/tickets")
    public MyTicketDetailResponse getBookingTickets(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long bookingId) {
        return myTicketsService.getBookingETickets(jwt.getSubject(), bookingId);
    }
}
