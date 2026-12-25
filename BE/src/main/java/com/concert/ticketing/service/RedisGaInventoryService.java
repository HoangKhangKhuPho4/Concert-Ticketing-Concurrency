package com.concert.ticketing.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Atomic Redis shared inventory counter for General Admission (GA) ticket tiers,
 * avoiding per-seat locking overhead when tickets have no assigned seat codes.
 */
@Service
@RequiredArgsConstructor
public class RedisGaInventoryService {

    private static final DefaultRedisScript<Long> DECREMENT_SCRIPT = new DefaultRedisScript<>("""
            local current = tonumber(redis.call('GET', KEYS[1]))
            local qty = tonumber(ARGV[1])
            if current == nil or current < qty then
              return -1
            end
            return redis.call('DECRBY', KEYS[1], qty)
            """, Long.class);

    private static final DefaultRedisScript<Long> INCREMENT_SCRIPT = new DefaultRedisScript<>("""
            local qty = tonumber(ARGV[1])
            return redis.call('INCRBY', KEYS[1], qty)
            """, Long.class);

    private final StringRedisTemplate redis;

    public void initializeCounterIfAbsent(Long eventId, String ticketType, long availableCount) {
        redis.opsForValue().setIfAbsent(key(eventId, ticketType), Long.toString(availableCount));
    }

    public boolean tryReserve(Long eventId, String ticketType, int quantity) {
        Long remaining = redis.execute(
                DECREMENT_SCRIPT,
                List.of(key(eventId, ticketType)),
                Integer.toString(quantity));
        return remaining != null && remaining >= 0;
    }

    public void release(Long eventId, String ticketType, int quantity) {
        redis.execute(
                INCREMENT_SCRIPT,
                List.of(key(eventId, ticketType)),
                Integer.toString(quantity));
    }

    private String key(Long eventId, String ticketType) {
        return "booking:ga:{" + eventId + "}:" + ticketType;
    }
}
