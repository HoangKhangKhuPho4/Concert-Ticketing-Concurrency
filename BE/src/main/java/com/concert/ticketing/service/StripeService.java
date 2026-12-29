package com.concert.ticketing.service;

import com.stripe.Stripe;
import com.stripe.exception.StripeException;
import com.stripe.model.PaymentIntent;
import com.stripe.model.checkout.Session;
import com.stripe.net.Webhook;
import com.stripe.net.RequestOptions;
import com.stripe.param.PaymentIntentCreateParams;
import com.stripe.param.checkout.SessionCreateParams;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Service
@Slf4j
public class StripeService {

    @Value("${app.payment.stripe.api-key:}")
    private String stripeApiKey;

    @Value("${app.payment.stripe.webhook-secret:}")
    private String webhookSecret;

    @PostConstruct
    public void init() {
        if (stripeApiKey != null && !stripeApiKey.isBlank() && !stripeApiKey.startsWith("sk_test_...")) {
            Stripe.apiKey = stripeApiKey;
            log.info("Stripe API initialized successfully.");
        } else {
            log.warn("Stripe API key is not configured or is placeholder. Stripe payments will require a valid test/live key.");
        }
    }
    private static final java.util.Set<String> ZERO_DECIMAL_CURRENCIES = java.util.Set.of(
            "bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg", "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf"
    );

    private long calculateAmountInCents(BigDecimal amount, String currency) {
        String curr = currency != null ? currency.toLowerCase().trim() : "usd";
        if (ZERO_DECIMAL_CURRENCIES.contains(curr)) {
            return amount.setScale(0, java.math.RoundingMode.HALF_UP).longValue();
        }
        return amount.multiply(BigDecimal.valueOf(100)).setScale(0, java.math.RoundingMode.HALF_UP).longValue();
    }

    public Session createStripeCheckoutSession(Long bookingId, BigDecimal amount, String currency, String idempotencyKey, String successUrl, String cancelUrl) throws StripeException {
        if (stripeApiKey == null || stripeApiKey.isBlank() || stripeApiKey.startsWith("sk_test_...")) {
            throw new IllegalStateException("Stripe API key is not configured. Please set STRIPE_SECRET_KEY in environment.");
        }

        long amountInCents = calculateAmountInCents(amount, currency);

        SessionCreateParams params = SessionCreateParams.builder()
                .setMode(SessionCreateParams.Mode.PAYMENT)
                .setSuccessUrl(successUrl)
                .setCancelUrl(cancelUrl)
                .setClientReferenceId(String.valueOf(bookingId))
                .putMetadata("bookingId", String.valueOf(bookingId))
                .putMetadata("idempotencyKey", idempotencyKey)
                .setPaymentIntentData(
                        SessionCreateParams.PaymentIntentData.builder()
                                .putMetadata("bookingId", String.valueOf(bookingId))
                                .putMetadata("idempotencyKey", idempotencyKey)
                                .build()
                )
                .addLineItem(
                        SessionCreateParams.LineItem.builder()
                                .setQuantity(1L)
                                .setPriceData(
                                        SessionCreateParams.LineItem.PriceData.builder()
                                                .setCurrency(currency != null ? currency.toLowerCase() : "usd")
                                                .setUnitAmount(amountInCents)
                                                .setProductData(
                                                        SessionCreateParams.LineItem.PriceData.ProductData.builder()
                                                                .setName("Concert Tickets - Booking #" + bookingId)
                                                                .build()
                                                )
                                                .build()
                                )
                                .build()
                )
                .build();

        RequestOptions options = RequestOptions.builder()
                .setIdempotencyKey(idempotencyKey)
                .build();

        return Session.create(params, options);
    }

    public Session retrieveCheckoutSession(String sessionId) throws StripeException {
        if (stripeApiKey == null || stripeApiKey.isBlank() || stripeApiKey.startsWith("sk_test_...")) {
            throw new IllegalStateException("Stripe API key is not configured. Please set STRIPE_SECRET_KEY in environment.");
        }
        return Session.retrieve(sessionId);
    }

    public com.stripe.model.Event constructWebhookEvent(String payload, String sigHeader) throws com.stripe.exception.SignatureVerificationException {
        if (webhookSecret == null || webhookSecret.isBlank()) {
            throw new IllegalStateException("Stripe webhook secret is not configured.");
        }
        return Webhook.constructEvent(payload, sigHeader, webhookSecret);
    }
}


