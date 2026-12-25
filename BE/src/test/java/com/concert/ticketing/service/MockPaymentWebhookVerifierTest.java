package com.concert.ticketing.service;

import com.concert.ticketing.dto.PaymentWebhookRequest;
import com.concert.ticketing.exception.WebhookAuthenticationException;
import com.concert.ticketing.exception.WebhookNotConfiguredException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class MockPaymentWebhookVerifierTest {

    @Test
    void signatureIsStableAcrossEquivalentDecimalScale() {
        MockPaymentWebhookVerifier verifier = new MockPaymentWebhookVerifier("local-test-secret");
        PaymentWebhookRequest signedRequest =
                new PaymentWebhookRequest(12L, "key-1", new BigDecimal("1250.00"));
        PaymentWebhookRequest equivalentRequest =
                new PaymentWebhookRequest(12L, "key-1", new BigDecimal("1250"));

        assertDoesNotThrow(() ->
                verifier.verify(equivalentRequest, verifier.sign(signedRequest)));
    }

    @Test
    void invalidSignatureIsRejected() {
        MockPaymentWebhookVerifier verifier = new MockPaymentWebhookVerifier("local-test-secret");
        PaymentWebhookRequest request =
                new PaymentWebhookRequest(12L, "key-1", new BigDecimal("1250.00"));

        assertThrows(WebhookAuthenticationException.class, () -> verifier.verify(request, "00"));
    }

    @Test
    void missingSecretDisablesWebhookProcessing() {
        MockPaymentWebhookVerifier verifier = new MockPaymentWebhookVerifier("");
        PaymentWebhookRequest request =
                new PaymentWebhookRequest(12L, "key-1", new BigDecimal("1250.00"));

        assertThrows(WebhookNotConfiguredException.class, () -> verifier.verify(request, "00"));
    }
}
