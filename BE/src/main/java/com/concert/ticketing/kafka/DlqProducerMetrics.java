package com.concert.ticketing.kafka;

import com.concert.ticketing.config.KafkaTopicConfig;
import com.concert.ticketing.dto.OrderCreatedEvent;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.Acknowledgment;
import org.springframework.stereotype.Component;

@Component
@Slf4j
public class DlqProducerMetrics {

    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final Counter dlqCounter;

    public DlqProducerMetrics(KafkaTemplate<String, Object> kafkaTemplate, MeterRegistry registry) {
        this.kafkaTemplate = kafkaTemplate;
        this.dlqCounter = Counter.builder("ticketflow.kafka.dlq.total")
                .description("Total number of messages routed to Dead Letter Queues")
                .register(registry);
    }

    public void sendToDlq(String topic, String key, Object event) {
        try {
            kafkaTemplate.send(topic, key, event);
            dlqCounter.increment();
            log.warn("Incremented Micrometer DLQ metric counter for topic: {}", topic);
        } catch (RuntimeException ex) {
            log.error("Failed to send message to DLQ topic: {}", topic, ex);
        }
    }
}
