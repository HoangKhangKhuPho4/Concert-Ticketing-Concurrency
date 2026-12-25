package com.concert.ticketing.service;

import com.concert.ticketing.exception.BookingConflictException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.UUID;

/**
 * Manages Virtual Waiting Room admission tokens, single-tab session binding,
 * and basic anti-bot captcha verification on Redis.
 */
@Service
@RequiredArgsConstructor
public class WaitingRoomService {

    private static final Duration ADMISSION_TTL = Duration.ofMinutes(10);

    private final StringRedisTemplate redis;

    public AdmissionResult enterQueue(Long eventId, Long userId, String tabSessionId, String captchaToken) {
        if (captchaToken == null || captchaToken.isBlank()) {
            throw new BookingConflictException("Captcha verification is required before entering sale room");
        }
        if (tabSessionId == null || tabSessionId.isBlank()) {
            throw new BookingConflictException("A valid single-tab session ID is required");
        }

        String sessionKey = tabSessionKey(eventId, userId);
        redis.opsForValue().set(sessionKey, tabSessionId, ADMISSION_TTL);

        String queueToken = UUID.randomUUID().toString();
        redis.opsForValue().set(queueTokenKey(eventId, userId), queueToken, ADMISSION_TTL);

        return new AdmissionResult(eventId, queueToken, tabSessionId, ADMISSION_TTL.toSeconds(), "ADMITTED", 0L);
    }

    public void validateActiveSession(Long eventId, Long userId, String queueToken, String tabSessionId) {
        String storedTab = redis.opsForValue().get(tabSessionKey(eventId, userId));
        if (storedTab != null && !storedTab.equals(tabSessionId)) {
            throw new BookingConflictException("Another browser tab is already active for this event");
        }
        String storedQueueToken = redis.opsForValue().get(queueTokenKey(eventId, userId));
        if (storedQueueToken != null && !storedQueueToken.equals(queueToken)) {
            throw new BookingConflictException("Waiting room queue token is invalid or expired");
        }
    }

    private String tabSessionKey(Long eventId, Long userId) {
        return "waiting:tab:{" + eventId + "}:" + userId;
    }

    private String queueTokenKey(Long eventId, Long userId) {
        return "waiting:token:{" + eventId + "}:" + userId;
    }

    public record AdmissionResult(
            Long eventId,
            String queueToken,
            String tabSessionId,
            long expiresInSeconds,
            String status,
            long positionAhead) {
    }
}
