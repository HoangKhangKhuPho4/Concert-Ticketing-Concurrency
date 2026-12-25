package com.concert.ticketing.service;

import com.concert.ticketing.dto.PaymentWebhookRequest;
import com.concert.ticketing.entity.Payment;
import com.concert.ticketing.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * Active payment reconciliation service (QueryDR) for pending payments whose webhook
 * may have been delayed or dropped before expiration.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentReconciliationService {

    private final PaymentRepository paymentRepository;
    private final PaymentGatewayClient gatewayClient;

    /**
     * Queries the gateway for the latest pending payment of a booking.
     *
     * @return a synthetic PaymentWebhookRequest if the gateway confirms SUCCESS, otherwise empty.
     */
    public Optional<PaymentWebhookRequest> queryConfirmedPayment(Long bookingId) {
        Optional<Payment> latestOpt =
                paymentRepository.findFirstByBookingIdOrderByPaymentDateDesc(bookingId);
        if (latestOpt.isEmpty()) {
            return Optional.empty();
        }
        Payment payment = latestOpt.get();
        if (!"PENDING".equals(payment.getTransactionStatus())) {
            return Optional.empty();
        }

        PaymentGatewayClient.QueryDrResult result =
                gatewayClient.queryTransaction(bookingId, payment.getIdempotencyKey());
        if (result != null && result.status() == PaymentGatewayClient.GatewayTxStatus.SUCCESS) {
            log.info("QueryDR confirmed payment for booking {} (key={})",
                    bookingId, payment.getIdempotencyKey());
            return Optional.of(new PaymentWebhookRequest(
                    bookingId, payment.getIdempotencyKey(), result.amountPaid()));
        }
        return Optional.empty();
    }
}
