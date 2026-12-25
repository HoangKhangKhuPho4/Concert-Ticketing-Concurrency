package com.concert.ticketing.service;

import com.concert.ticketing.dto.PaymentWebhookRequest;
import com.concert.ticketing.exception.WebhookAuthenticationException;
import com.concert.ticketing.exception.WebhookNotConfiguredException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

@Component
public class MockPaymentWebhookVerifier {

    private final String secret;

    public MockPaymentWebhookVerifier(
            @Value("${app.payment.webhook-secret:}") String secret) {
        this.secret = secret;
    }

    public void verify(PaymentWebhookRequest request, String signature) {
        if (secret == null || secret.isBlank()) {
            throw new WebhookNotConfiguredException("Payment webhook secret is not configured");
        }
        if (signature == null || signature.isBlank()) {
            throw new WebhookAuthenticationException("Payment webhook signature is missing");
        }
        byte[] expected = hmac(canonicalPayload(request));
        byte[] received;
        try {
            received = HexFormat.of().parseHex(signature);
        } catch (IllegalArgumentException ex) {
            throw new WebhookAuthenticationException("Payment webhook signature is invalid");
        }
        if (!MessageDigest.isEqual(expected, received)) {
            throw new WebhookAuthenticationException("Payment webhook signature is invalid");
        }
    }

    public String sign(PaymentWebhookRequest request) {
        if (secret == null || secret.isBlank()) {
            throw new WebhookNotConfiguredException("Payment webhook secret is not configured");
        }
        return HexFormat.of().formatHex(hmac(canonicalPayload(request)));
    }

    private String canonicalPayload(PaymentWebhookRequest request) {
        BigDecimal normalizedAmount = request.amountPaid().stripTrailingZeros();
        return request.bookingId() + ":" + request.idempotencyKey() + ":"
                + normalizedAmount.toPlainString();
    }

    private byte[] hmac(String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to calculate payment webhook signature", ex);
        }
    }
}
