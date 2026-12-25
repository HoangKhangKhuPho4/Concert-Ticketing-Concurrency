package com.concert.ticketing.service;

import com.concert.ticketing.dto.PaymentWebhookRequest;
import com.concert.ticketing.entity.Payment;
import com.concert.ticketing.repository.PaymentRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaymentReconciliationServiceTest {

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private PaymentGatewayClient gatewayClient;

    @InjectMocks
    private PaymentReconciliationService reconciliationService;

    @Test
    void queryConfirmedPaymentReturnsRequestWhenGatewayReportsSuccess() {
        Payment pending = Payment.builder()
                .id(10L)
                .idempotencyKey("idem-123")
                .transactionStatus("PENDING")
                .amountPaid(new BigDecimal("1850000.00"))
                .build();
        when(paymentRepository.findFirstByBookingIdOrderByPaymentDateDesc(1L))
                .thenReturn(Optional.of(pending));
        when(gatewayClient.queryTransaction(1L, "idem-123"))
                .thenReturn(new PaymentGatewayClient.QueryDrResult(
                        PaymentGatewayClient.GatewayTxStatus.SUCCESS,
                        new BigDecimal("1850000.00")));

        Optional<PaymentWebhookRequest> result = reconciliationService.queryConfirmedPayment(1L);

        assertTrue(result.isPresent());
        assertEquals(1L, result.get().bookingId());
        assertEquals("idem-123", result.get().idempotencyKey());
        assertEquals(new BigDecimal("1850000.00"), result.get().amountPaid());
    }

    @Test
    void queryConfirmedPaymentSkipsNonPendingPayment() {
        Payment alreadySuccess = Payment.builder()
                .id(11L)
                .idempotencyKey("idem-done")
                .transactionStatus("SUCCESS")
                .build();
        when(paymentRepository.findFirstByBookingIdOrderByPaymentDateDesc(2L))
                .thenReturn(Optional.of(alreadySuccess));

        Optional<PaymentWebhookRequest> result = reconciliationService.queryConfirmedPayment(2L);

        assertTrue(result.isEmpty());
        verifyNoInteractions(gatewayClient);
    }
}
