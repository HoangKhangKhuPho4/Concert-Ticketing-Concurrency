package com.concert.ticketing.service;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;

/**
 * Default mock QueryDR client used when no external payment gateway SDK is configured.
 */
@Component
public class MockPaymentGatewayClient implements PaymentGatewayClient {

    @Override
    public QueryDrResult queryTransaction(Long bookingId, String idempotencyKey) {
        return new QueryDrResult(GatewayTxStatus.NOT_FOUND, BigDecimal.ZERO);
    }
}
