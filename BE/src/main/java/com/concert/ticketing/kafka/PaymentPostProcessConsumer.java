package com.concert.ticketing.kafka;

import com.concert.ticketing.config.KafkaTopicConfig;
import com.concert.ticketing.dto.PaymentSucceededEvent;
import com.concert.ticketing.repository.BookingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.Acknowledgment;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.Set;

@Component
@RequiredArgsConstructor
@Slf4j
public class PaymentPostProcessConsumer {

    private final StringRedisTemplate redisTemplate;
    private final BookingRepository bookingRepository;

    @KafkaListener(topics = KafkaTopicConfig.PAYMENT_SUCCEEDED_TOPIC, groupId = "ticketflow-group")
    public void consume(PaymentSucceededEvent event, Acknowledgment acknowledgment) {
        log.info("Processing PaymentSucceededEvent for bookingId: {}, userId: {}, eventId: {}",
                event.bookingId(), event.userId(), event.eventId());
        try {
            boolean isPaid = bookingRepository.findById(event.bookingId())
                    .map(b -> "PAID".equals(b.getBookingStatus()))
                    .orElse(false);
            if (!isPaid) {
                log.warn("Booking {} is not PAID yet; skipping duplicate/premature post-process", event.bookingId());
                if (acknowledgment != null) {
                    acknowledgment.acknowledge();
                }
                return;
            }

            String inventoryPattern = "event:" + event.eventId() + ":*";
            Set<String> keys = redisTemplate.keys(inventoryPattern);
            if (keys != null && !keys.isEmpty()) {
                redisTemplate.delete(keys);
                log.info("Evicted {} inventory/pricing cache keys matching pattern {}", keys.size(), inventoryPattern);
            }
            log.info("Electronic ticket successfully issued/finalized for paid bookingId: {}", event.bookingId());
            if (acknowledgment != null) {
                acknowledgment.acknowledge();
            }
        } catch (RuntimeException ex) {
            log.error("Transient error post-processing PaymentSucceededEvent for bookingId: {}", event.bookingId(), ex);
            if (acknowledgment != null) {
                acknowledgment.nack(Duration.ofSeconds(2));
            } else {
                throw ex;
            }
        }
    }
}
