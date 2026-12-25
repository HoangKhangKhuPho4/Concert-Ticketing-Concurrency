package com.concert.ticketing.service;

import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.lang.reflect.Method;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;

class StripeServiceCurrencyTest {

    @Test
    void testCalculateAmountInCents() throws Exception {
        StripeService service = new StripeService();
        Method method = StripeService.class.getDeclaredMethod("calculateAmountInCents", BigDecimal.class, String.class);
        method.setAccessible(true);

        // USD (Decimal currency: multiply by 100)
        BigDecimal usdAmount = new BigDecimal("49.99");
        long usdCents = (long) method.invoke(service, usdAmount, "USD");
        assertEquals(4999L, usdCents);

        // VND (Zero-decimal currency: no multiplication)
        BigDecimal vndAmount = new BigDecimal("1200000");
        long vndCents = (long) method.invoke(service, vndAmount, "VND");
        assertEquals(1200000L, vndCents);

        // JPY (Zero-decimal currency)
        BigDecimal jpyAmount = new BigDecimal("5000");
        long jpyCents = (long) method.invoke(service, jpyAmount, "jpy");
        assertEquals(5000L, jpyCents);
    }
}
