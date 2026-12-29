package com.concert.ticketing.controller;

import com.concert.ticketing.dto.BookingResponse;
import com.concert.ticketing.dto.CheckoutResponse;
import com.concert.ticketing.dto.PaymentWebhookRequest;
import com.concert.ticketing.dto.PaymentWebhookResponse;
import com.concert.ticketing.dto.ReserveTicketRequest;
import com.concert.ticketing.dto.TierHoldRequest;
import com.concert.ticketing.dto.MockPaymentCompleteRequest;
import com.concert.ticketing.service.BookingService;
import com.concert.ticketing.service.MockPaymentWebhookVerifier;
import com.concert.ticketing.service.PromoCodeService;
import com.concert.ticketing.service.StripeService;
import com.concert.ticketing.service.TicketQrService;
import java.math.BigDecimal;
import com.concert.ticketing.repository.UserRepository;
import com.concert.ticketing.exception.BookingNotFoundException;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;
    private final MockPaymentWebhookVerifier webhookVerifier;
    private final PromoCodeService promoCodeService;
    private final TicketQrService ticketQrService;
    private final StripeService stripeService;
    private final UserRepository userRepository;

    @Value("${app.frontend.origin:http://localhost:5173}")
    private String frontendOrigin;


    @PostMapping("/bookings/hold")
    @ResponseStatus(HttpStatus.CREATED)
    public BookingResponse hold(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ReserveTicketRequest request) {
        return bookingService.hold(jwt.getSubject(), request);
    }

    @PostMapping("/bookings/hold-tier")
    @ResponseStatus(HttpStatus.CREATED)
    public BookingResponse holdByTier(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody TierHoldRequest request) {
        return bookingService.holdByTier(jwt.getSubject(), request);
    }

    @PostMapping("/bookings/{bookingId}/checkout")
    public CheckoutResponse checkout(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long bookingId) {
        return bookingService.checkout(jwt.getSubject(), bookingId);
    }

    @PostMapping("/bookings/{bookingId}/cancel")
    public BookingResponse cancel(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long bookingId) {
        return bookingService.cancel(jwt.getSubject(), bookingId);
    }

    @GetMapping("/bookings/{bookingId}")
    public BookingResponse getBooking(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long bookingId) {
        return bookingService.getBooking(jwt.getSubject(), bookingId);
    }

    @GetMapping("/bookings/reference/{bookingReference}")
    public BookingResponse getBookingByReference(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String bookingReference) {
        return bookingService.getBookingByReference(jwt.getSubject(), bookingReference);
    }

    @GetMapping("/bookings/{bookingId}/qr")
    public TicketQrService.RotatingQrPayload getRotatingQr(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long bookingId,
            @RequestParam(required = false) String pin) {
        var user = userRepository.findByEmail(jwt.getSubject())
                .orElseThrow(() -> new BookingNotFoundException("User not found"));
        bookingService.getBooking(jwt.getSubject(), bookingId);
        return ticketQrService.generateRotatingQr(bookingId, user.getId(), null, pin);
    }

    @PostMapping("/bookings/validate-promo")
    public java.util.Map<String, Object> validatePromo(@RequestBody ValidatePromoRequest request) {
        var discount = promoCodeService.validateAndGetDiscount(request.code(), request.cardBin());
        return java.util.Map.of("code", request.code().trim().toUpperCase(), "discount", discount);
    }

    public record ValidatePromoRequest(String code, String cardBin) {
    }

    @PostMapping("/payments/webhook")
    public PaymentWebhookResponse paymentWebhook(
            @RequestHeader(name = "X-Payment-Signature", required = false) String signature,
            @Valid @RequestBody PaymentWebhookRequest request) {
        webhookVerifier.verify(request, signature);
        return bookingService.confirmPayment(request);
    }

    @PostMapping("/payments/mock/complete")
    public PaymentWebhookResponse completeMockPayment(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody MockPaymentCompleteRequest request) {
        return bookingService.completeMockPayment(jwt.getSubject(), request);
    }

    @PostMapping("/payments/stripe/create-intent")
    public java.util.Map<String, Object> createStripeIntent(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody StripeIntentRequest request) {
        var user = userRepository.findByEmail(jwt.getSubject())
                .orElseThrow(() -> new BookingNotFoundException("User not found"));
        CheckoutResponse checkout = bookingService.checkout(jwt.getSubject(), request.bookingId());
        try {
            String successUrl = frontendOrigin + "/?payment=success&bookingId=" + request.bookingId()
                    + "&session_id={CHECKOUT_SESSION_ID}";
            String cancelUrl = frontendOrigin + "/?payment=cancel&bookingId=" + request.bookingId();
            
            var session = stripeService.createStripeCheckoutSession(
                    request.bookingId(),
                    checkout.amount(),
                    request.currency() != null ? request.currency() : "usd",
                    checkout.idempotencyKey(),
                    successUrl,
                    cancelUrl
            );

            return java.util.Map.of(
                    "checkoutUrl", session.getUrl(),
                    "sessionId", session.getId(),
                    "amount", checkout.amount(),
                    "idempotencyKey", checkout.idempotencyKey()
            );
        } catch (Exception e) {
            throw new RuntimeException("Failed to create Stripe Checkout Session: " + e.getMessage(), e);
        }
    }

    public record StripeIntentRequest(Long bookingId, String currency) {}

    public record StripeVerifySessionRequest(Long bookingId, String sessionId) {}

    @PostMapping("/payments/stripe/verify-session")
    public PaymentWebhookResponse verifyStripeSession(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody StripeVerifySessionRequest request) {
        if (request.bookingId() == null || request.sessionId() == null || request.sessionId().isBlank()) {
            throw new IllegalArgumentException("bookingId and sessionId are required");
        }
        bookingService.getBooking(jwt.getSubject(), request.bookingId());
        try {
            com.stripe.model.checkout.Session session = stripeService.retrieveCheckoutSession(request.sessionId());
            if (!"paid".equalsIgnoreCase(session.getPaymentStatus())) {
                return new PaymentWebhookResponse(request.bookingId(), "PENDING_PAYMENT", "PENDING");
            }
            java.util.Map<String, String> metadata = session.getMetadata();
            if (metadata == null || !String.valueOf(request.bookingId()).equals(metadata.get("bookingId"))) {
                throw new IllegalArgumentException("Stripe session does not match booking");
            }
            return confirmStripePayment(metadata, session.getAmountTotal(), session.getCurrency());
        } catch (com.stripe.exception.StripeException e) {
            throw new RuntimeException("Failed to verify Stripe session: " + e.getMessage(), e);
        }
    }

    @PostMapping("/payments/stripe/webhook")
    public PaymentWebhookResponse stripeWebhook(
            @RequestHeader(name = "Stripe-Signature", required = false) String sigHeader,
            @RequestBody String payload) {
        try {
            com.stripe.model.Event event = stripeService.constructWebhookEvent(payload, sigHeader);
            if ("checkout.session.completed".equals(event.getType())) {
                com.stripe.model.checkout.Session session = (com.stripe.model.checkout.Session)
                        event.getDataObjectDeserializer().getObject().orElse(null);
                if (session != null && "paid".equalsIgnoreCase(session.getPaymentStatus())) {
                    return confirmStripePayment(session.getMetadata(), session.getAmountTotal(), session.getCurrency());
                }
            } else if ("payment_intent.succeeded".equals(event.getType())) {
                com.stripe.model.PaymentIntent paymentIntent = (com.stripe.model.PaymentIntent)
                        event.getDataObjectDeserializer().getObject().orElse(null);
                if (paymentIntent != null) {
                    return confirmStripePayment(paymentIntent.getMetadata(), paymentIntent.getAmount(), paymentIntent.getCurrency());
                }
            }
            return new PaymentWebhookResponse(null, "IGNORED", "IGNORED");
        } catch (com.stripe.exception.SignatureVerificationException e) {
            throw new org.springframework.web.server.ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid signature");
        } catch (Exception e) {
            throw new RuntimeException("Stripe webhook error: " + e.getMessage(), e);
        }
    }

    private PaymentWebhookResponse confirmStripePayment(
            java.util.Map<String, String> metadata, Long rawAmount, String currency) {
        if (metadata == null || rawAmount == null) {
            return new PaymentWebhookResponse(null, "IGNORED", "IGNORED");
        }
        String idempotencyKey = metadata.get("idempotencyKey");
        String bookingIdStr = metadata.get("bookingId");
        if (idempotencyKey == null || bookingIdStr == null) {
            return new PaymentWebhookResponse(null, "IGNORED", "IGNORED");
        }
        Long bookingId = Long.valueOf(bookingIdStr);
        BigDecimal amountPaid = BigDecimal.valueOf(rawAmount);
        if (!isZeroDecimal(currency)) {
            amountPaid = amountPaid.divide(BigDecimal.valueOf(100));
        }
        return bookingService.confirmPayment(new PaymentWebhookRequest(bookingId, idempotencyKey, amountPaid));
    }

    private boolean isZeroDecimal(String currency) {
        return java.util.Set.of(
                "bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg", "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf"
        ).contains(currency != null ? currency.toLowerCase() : "");
    }

}
