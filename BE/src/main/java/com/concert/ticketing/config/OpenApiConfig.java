package com.concert.ticketing.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI concertTicketingOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("TicketFlow — Concert Ticketing Concurrency API")
                        .version("0.1.0")
                        .description("High-concurrency concert ticketing backend solving race conditions, temporary ticket holds, and overselling."));
    }
}
