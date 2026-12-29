package com.concert.ticketing.service;

import com.concert.ticketing.exception.BookingConflictException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.time.Instant;
import java.util.Base64;

/**
 * Generates time-windowed rotating QR payloads (60-second window) with optional PIN check (BR-06).
 */
@Service
public class TicketQrService {

    private static final long WINDOW_SECONDS = 60L;

    @Value("${app.qr.secret:ticketflow-rotating-qr-secret-key-2026}")
    private String qrSecret;

    public RotatingQrPayload generateRotatingQr(Long bookingId, Long userId, String expectedPin, String providedPin) {
        if (expectedPin != null && !expectedPin.isBlank() && !expectedPin.equals(providedPin)) {
            throw new BookingConflictException("Invalid ticket security PIN");
        }
        long window = Instant.now().getEpochSecond() / WINDOW_SECONDS;
        long expiresIn = WINDOW_SECONDS - (Instant.now().getEpochSecond() % WINDOW_SECONDS);
        String raw = bookingId + ":" + userId + ":" + window;
        String signature = sign(raw);
        String token = "TFL-" + bookingId + "-" + window + "-" + signature.substring(0, 12);
        return new RotatingQrPayload(bookingId, token, expiresIn);
    }

    /**
     * Computes a URL-safe Base64 HMAC-SHA256 signature for a raw QR payload string.
     */
    public String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(qrSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Failed to sign QR payload", ex);
        }
    }

    public record RotatingQrPayload(Long bookingId, String qrToken, long refreshInSeconds) {
    }
}
