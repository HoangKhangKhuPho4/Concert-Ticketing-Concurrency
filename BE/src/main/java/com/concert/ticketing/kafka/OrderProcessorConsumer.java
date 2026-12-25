package com.concert.ticketing.kafka;

import com.concert.ticketing.config.KafkaTopicConfig;
import com.concert.ticketing.dto.OrderCreatedEvent;
import com.concert.ticketing.exception.BookingConflictException;
import com.concert.ticketing.exception.BookingNotFoundException;
import com.concert.ticketing.service.BookingPersistenceService;
import com.concert.ticketing.service.RedisBookingLockService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.Acknowledgment;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class OrderProcessorConsumer {

    private final BookingPersistenceService persistence;
    private final RedisBookingLockService redisLocks;
    private final DlqProducerMetrics dlqMetrics;

    @KafkaListener(topics = KafkaTopicConfig.ORDER_CREATED_TOPIC, groupId = "ticketflow-group")
    public void consume(OrderCreatedEvent event, Acknowledgment acknowledgment) {
        log.info("Processing OrderCreatedEvent for bookingReference: {}, eventId: {}, userId: {}",
                event.bookingReference(), event.eventId(), event.userId());
        try {
            persistence.createHold(
                    event.userId(),
                    event.eventId(),
                    event.ticketIds(),
                    event.lockToken()
            );
            if (acknowledgment != null) {
                acknowledgment.acknowledge();
            }
            log.info("Successfully processed and stored hold for bookingReference: {}", event.bookingReference());
        } catch (BookingConflictException | BookingNotFoundException ex) {
            log.warn("Business rejection for OrderCreatedEvent {}: {}. Releasing Redis lock.",
                    event.bookingReference(), ex.getMessage());
            try {
                redisLocks.release(
                        event.eventId(),
                        event.userId(),
                        event.ticketIds(),
                        event.lockToken()
                );
            } catch (RuntimeException cleanupEx) {
                log.error("Failed to release Redis locks during compensation for event {}",
                        event.bookingReference(), cleanupEx);
            }
            if (acknowledgment != null) {
                acknowledgment.acknowledge();
            }
        } catch (RuntimeException ex) {
            // Enterprise DLQ Pattern with Prometheus Metric Tracking
            log.error("Persistent failure processing OrderCreatedEvent {} — forwarding to DLQ topic: {}",
                    event.bookingReference(), KafkaTopicConfig.ORDER_CREATED_DLQ, ex);
            
            dlqMetrics.sendToDlq(
                    KafkaTopicConfig.ORDER_CREATED_DLQ,
                    String.valueOf(event.ticketIds().get(0)),
                    event
            );

            if (acknowledgment != null) {
                acknowledgment.acknowledge();
            }
        }
    }
}



