package com.concert.ticketing.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RedisBookingLockService {

    private static final DefaultRedisScript<Long> ACQUIRE_SCRIPT = new DefaultRedisScript<>("""
            for i = 1, #KEYS do
              if redis.call('EXISTS', KEYS[i]) == 1 then return 0 end
            end
            for i = 1, #KEYS do
              redis.call('SET', KEYS[i], ARGV[1], 'PX', ARGV[2])
            end
            return 1
            """, Long.class);

    private static final DefaultRedisScript<Long> EXTEND_SCRIPT = new DefaultRedisScript<>("""
            for i = 1, #KEYS do
              if redis.call('GET', KEYS[i]) ~= ARGV[1] then return 0 end
            end
            for i = 1, #KEYS do
              redis.call('PEXPIRE', KEYS[i], ARGV[2])
            end
            return 1
            """, Long.class);

    private static final DefaultRedisScript<Long> RESET_SCRIPT = new DefaultRedisScript<>("""
            for i = 1, #KEYS do
              if redis.call('GET', KEYS[i]) ~= ARGV[1] then return 0 end
            end
            local ttl = tonumber(ARGV[2])
            if ttl <= 0 then
              for i = 1, #KEYS do redis.call('DEL', KEYS[i]) end
              return 1
            end
            for i = 1, #KEYS do redis.call('PEXPIRE', KEYS[i], ttl) end
            return 1
            """, Long.class);

    private static final DefaultRedisScript<Long> RELEASE_SCRIPT = new DefaultRedisScript<>("""
            local removed = 0
            for i = 1, #KEYS do
              if redis.call('GET', KEYS[i]) == ARGV[1] then
                removed = removed + redis.call('DEL', KEYS[i])
              end
            end
            return removed
            """, Long.class);

    private final StringRedisTemplate redis;

    public boolean acquire(Long eventId, Long userId, List<Long> ticketIds, String token, long ttlMillis) {
        List<String> keys = keys(eventId, userId, ticketIds);
        Long result = redis.execute(ACQUIRE_SCRIPT, keys, token, Long.toString(ttlMillis));
        if (result == null) {
            throw new IllegalStateException("Redis did not return a booking lock result");
        }
        return result == 1;
    }

    public boolean extend(
            Long eventId, Long userId, List<Long> ticketIds, String token, long ttlMillis) {
        Long result = redis.execute(
                EXTEND_SCRIPT, keys(eventId, userId, ticketIds), token, Long.toString(ttlMillis));
        if (result == null) {
            throw new IllegalStateException("Redis did not return a booking lock result");
        }
        return result == 1;
    }

    public void restoreExpiry(
            Long eventId,
            Long userId,
            List<Long> ticketIds,
            String token,
            long ttlMillis) {
        Long result = redis.execute(
                RESET_SCRIPT, keys(eventId, userId, ticketIds), token, Long.toString(ttlMillis));
        if (result == null) {
            throw new IllegalStateException("Redis did not return a booking lock result");
        }
    }

    public void release(Long eventId, Long userId, List<Long> ticketIds, String token) {
        if (token == null || token.isBlank()) {
            return;
        }
        Long result = redis.execute(RELEASE_SCRIPT, keys(eventId, userId, ticketIds), token);
        if (result == null) {
            throw new IllegalStateException("Redis did not return a booking lock result");
        }
    }

    public void cacheDraftBooking(String keySuffix, String payloadJson, long ttlSeconds) {
        redis.opsForValue().set(
                "booking:draft:" + keySuffix,
                payloadJson,
                java.time.Duration.ofSeconds(ttlSeconds));
    }

    public String getDraftBooking(String keySuffix) {
        return redis.opsForValue().get("booking:draft:" + keySuffix);
    }

    private List<String> keys(Long eventId, Long userId, List<Long> ticketIds) {
        String hashTag = "{" + eventId + "}";
        List<String> keys = new ArrayList<>(ticketIds.size() + 1);
        keys.add("booking:hold:" + hashTag + ":user:" + userId);
        ticketIds.stream().sorted()
                .map(ticketId -> "booking:hold:" + hashTag + ":ticket:" + ticketId)
                .forEach(keys::add);
        return keys;
    }
}
