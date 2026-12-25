package com.concert.ticketing.service;

import java.math.BigDecimal;

/**
 * Abstraction for active payment status inquiry (QueryDR) against external gateways.
 */
public interface PaymentGatewayClient {

    QueryDrResult queryTransaction(Long bookingId, String idempotencyKey);

    enum GatewayTxStatus {
        SUCCESS,
        PENDING,
        FAILED,
        NOT_FOUND
    }

    record QueryDrResult(GatewayTxStatus status, BigDecimal amountPaid) {
    }
}
