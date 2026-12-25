package com.concert.ticketing.service;

import com.concert.ticketing.dto.BatchGenerateTicketsRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;

@SpringBootTest
@ActiveProfiles("local")
public class LoadTestDataSeeder {

    @Autowired
    private AdminEventService adminEventService;

    @Test
    void seed1000TicketsForEvent1() {
        BatchGenerateTicketsRequest request = new BatchGenerateTicketsRequest(
                "GA STANDING",
                "Khu vực tự do",
                "GA",
                1,
                1000,
                new BigDecimal("850000.00")
        );
        int count = adminEventService.batchGenerateTickets(1L, request);
        System.out.println("Seeded " + count + " tickets for event 1.");
    }
}