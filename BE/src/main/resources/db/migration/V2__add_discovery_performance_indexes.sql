-- ============================================================================
-- Migration V2: Add Performance Indexes for Event Discovery Module
-- ============================================================================
-- These indexes support the read-heavy Discovery API queries:
-- 1. Search by keyword (title, category, lineup) + filters (city, date range)
-- 2. Featured/Hot events queries
-- 3. Event detail joins (venue, organizer, lineup)
-- ============================================================================

USE concert_ticketing;

-- 1. Composite index for the main search query:
--    WHERE status = 'UPCOMING' AND category = ? AND venue.city = ? AND start_date BETWEEN ? AND ?
--    The query joins events -> venues, so we need index on events for filtering + join
CREATE INDEX idx_events_discovery_search 
    ON events (status, category, start_date, venue_id);

-- 2. Covering index for Featured events:
--    WHERE status = 'UPCOMING' AND featured = TRUE ORDER BY start_date LIMIT ?
CREATE INDEX idx_events_featured 
    ON events (status, featured, start_date);

-- 3. Covering index for Hot events:
--    WHERE status = 'UPCOMING' AND hot_rank IS NOT NULL ORDER BY hot_rank, start_date LIMIT ?
CREATE INDEX idx_events_hot 
    ON events (status, hot_rank, start_date);

-- 4. Index for Event Detail join path (events -> venues -> city filter)
--    Already have idx_venues_city from V1, but add composite for join efficiency
CREATE INDEX idx_events_venue_city 
    ON events (venue_id, status);

-- 5. Index for lineup search (event_lineup table)
--    The search joins events -> event_lineup to match artist_name
CREATE INDEX idx_event_lineup_artist 
    ON event_lineup (artist_name);

-- 6. Composite index for sessions query:
--    SELECT * FROM event_sessions WHERE event_id = ? ORDER BY start_date
CREATE INDEX idx_event_sessions_event_start 
    ON event_sessions (event_id, start_date);

-- 7. Index for ticket tier aggregation query:
--    SELECT ticket_type, COUNT(*), SUM(CASE WHEN availability_status = 'AVAILABLE' THEN 1 ELSE 0 END)
--    FROM tickets WHERE event_id = ? GROUP BY ticket_type
CREATE INDEX idx_tickets_event_type_status 
    ON tickets (event_id, ticket_type, availability_status);

-- 8. Fulltext index for keyword search on title/description (MySQL 8.0+)
--    This enables natural language search: MATCH(title, description) AGAINST(? IN NATURAL LANGUAGE MODE)
--    Note: Only add if using MATCH AGAINST instead of LIKE %...%
-- ALTER TABLE events ADD FULLTEXT INDEX ft_events_title_description (title, description);

-- ============================================================================
-- Verification Queries (run manually after migration):
-- ============================================================================
-- SHOW INDEX FROM events;
-- SHOW INDEX FROM event_lineup;
-- SHOW INDEX FROM event_sessions;
-- SHOW INDEX FROM tickets;
-- EXPLAIN SELECT * FROM events e JOIN venues v ON e.venue_id = v.venue_id 
--   WHERE e.status = 'UPCOMING' AND e.category = 'Âm nhạc' AND v.city = 'TP. Hồ Chí Minh' 
--   AND e.start_date BETWEEN '2026-01-01' AND '2026-12-31' ORDER BY e.start_date LIMIT 12;