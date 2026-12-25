package com.concert.ticketing.controller;

import com.concert.ticketing.entity.User;
import com.concert.ticketing.exception.BookingNotFoundException;
import com.concert.ticketing.repository.UserRepository;
import com.concert.ticketing.service.WaitingRoomService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/waiting-room")
@RequiredArgsConstructor
public class WaitingRoomController {

    private final WaitingRoomService waitingRoomService;
    private final UserRepository userRepository;

    @PostMapping("/enter")
    public WaitingRoomService.AdmissionResult enter(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody EnterWaitingRoomRequest request) {
        User user = userRepository.findByEmail(jwt.getSubject())
                .orElseThrow(() -> new BookingNotFoundException("User not found"));
        return waitingRoomService.enterQueue(
                request.eventId(), user.getId(), request.tabSessionId(), request.captchaToken());
    }

    public record EnterWaitingRoomRequest(
            @NotNull Long eventId,
            @NotBlank String tabSessionId,
            @NotBlank String captchaToken) {
    }
}
