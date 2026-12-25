package com.concert.ticketing.service;

import com.concert.ticketing.exception.BookingConflictException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Set;

/**
 * Validates promo codes, presale codes, and partner bank BIN prefixes (AF-02, BR-07).
 */
@Service
public class PromoCodeService {

    private static final Map<String, PromoRule> RULES = Map.of(
            "TFMOMO100", new PromoRule(new BigDecimal("100000"), Set.of()),
            "TICKETFLOW50", new PromoRule(new BigDecimal("50000"), Set.of()),
            "PRESALE_TCB", new PromoRule(new BigDecimal("150000"), Set.of("422150", "970407"))
    );

    public BigDecimal validateAndGetDiscount(String code, String cardBin) {
        if (code == null || code.isBlank()) {
            return BigDecimal.ZERO;
        }
        PromoRule rule = RULES.get(code.trim().toUpperCase());
        if (rule == null) {
            throw new BookingConflictException("Invalid or expired promo code");
        }
        if (!rule.allowedBins().isEmpty()) {
            if (cardBin == null || cardBin.length() < 6
                    || !rule.allowedBins().contains(cardBin.substring(0, 6))) {
                throw new BookingConflictException("Card BIN is not eligible for this presale code");
            }
        }
        return rule.discount();
    }

    private record PromoRule(BigDecimal discount, Set<String> allowedBins) {
    }
}
