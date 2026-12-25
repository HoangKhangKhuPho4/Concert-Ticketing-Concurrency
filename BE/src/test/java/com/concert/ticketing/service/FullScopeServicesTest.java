package com.concert.ticketing.service;

import com.concert.ticketing.exception.BookingConflictException;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FullScopeServicesTest {

    private final PromoCodeService promoCodeService = new PromoCodeService();

    @Test
    void promoCodeValidatesBinForPresale() {
        BigDecimal discount = promoCodeService.validateAndGetDiscount("PRESALE_TCB", "422150123456");
        assertEquals(new BigDecimal("150000"), discount);

        assertThrows(BookingConflictException.class,
                () -> promoCodeService.validateAndGetDiscount("PRESALE_TCB", "400000123456"));
    }

    @Test
    void ticketQrEnforcesPinAndSignsToken() {
        TicketQrService qrService = new TicketQrService();
        ReflectionTestUtils.setField(qrService, "qrSecret", "test-secret-key-2026");

        assertThrows(BookingConflictException.class,
                () -> qrService.generateRotatingQr(10L, 1L, "123456", "000000"));

        TicketQrService.RotatingQrPayload payload =
                qrService.generateRotatingQr(10L, 1L, "123456", "123456");
        assertTrue(payload.qrToken().startsWith("TFL-10-"));
        assertTrue(payload.refreshInSeconds() >= 1 && payload.refreshInSeconds() <= 60);
    }
}
