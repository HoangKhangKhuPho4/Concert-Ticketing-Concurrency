-- ============================================================================
-- TicketFlow — MySQL 8.0 Full Schema & Seed Data (One-Shot Import)
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+07:00';

CREATE DATABASE IF NOT EXISTS concert_ticketing
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE concert_ticketing;

-- ----------------------------------------------------------------------------
-- 1. Tables (including event discovery and external-source metadata)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
    user_id           BIGINT       NOT NULL AUTO_INCREMENT,
    name              VARCHAR(120) NOT NULL,
    email             VARCHAR(150) NOT NULL,
    password          VARCHAR(255) NOT NULL,
    phone_number      VARCHAR(20)  NULL,
    phone_country_code VARCHAR(5)  NULL,
    date_of_birth     DATE         NULL,
    gender            VARCHAR(20)  NULL,
    avatar_url        VARCHAR(500) NULL,
    role              VARCHAR(20)  NOT NULL DEFAULT 'ROLE_USER',
    registration_date DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    UNIQUE KEY uk_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    token      VARCHAR(128) NOT NULL,
    user_id    BIGINT       NOT NULL,
    expires_at TIMESTAMP(6) NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_refresh_tokens_token (token),
    CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS organizers (
    organizer_id      BIGINT       NOT NULL AUTO_INCREMENT,
    organization_name VARCHAR(150) NOT NULL,
    contact_email     VARCHAR(150) NULL,
    phone             VARCHAR(20)  NULL,
    PRIMARY KEY (organizer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE organizers MODIFY contact_email VARCHAR(150) NULL;

CREATE TABLE IF NOT EXISTS venues (
    venue_id   BIGINT       NOT NULL AUTO_INCREMENT,
    venue_name VARCHAR(150) NOT NULL,
    address    VARCHAR(255) NOT NULL,
    city       VARCHAR(100) NOT NULL,
    capacity   INT          NULL,
    facilities TEXT         NULL,
    PRIMARY KEY (venue_id),
    INDEX idx_venues_city (city)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE venues MODIFY capacity INT NULL;

CREATE TABLE IF NOT EXISTS events (
    event_id     BIGINT       NOT NULL AUTO_INCREMENT,
    venue_id     BIGINT       NOT NULL,
    organizer_id BIGINT       NOT NULL,
    title        VARCHAR(200) NOT NULL,
    description  TEXT         NULL,
    category     VARCHAR(80)  NOT NULL,
    start_date   DATETIME     NOT NULL,
    end_date     DATETIME     NOT NULL,
    status       VARCHAR(30)  NOT NULL DEFAULT 'UPCOMING',
    image_url    VARCHAR(1000) NULL,
    featured     BOOLEAN      NOT NULL DEFAULT FALSE,
    hot_rank     INT          NULL,
    PRIMARY KEY (event_id),
    CONSTRAINT fk_events_venue     FOREIGN KEY (venue_id)     REFERENCES venues (venue_id),
    CONSTRAINT fk_events_organizer FOREIGN KEY (organizer_id) REFERENCES organizers (organizer_id),
    INDEX idx_events_category_start (category, start_date),
    INDEX idx_events_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS event_lineup (
    event_id     BIGINT       NOT NULL,
    lineup_order INT          NOT NULL,
    artist_name  VARCHAR(150) NOT NULL,
    PRIMARY KEY (event_id, lineup_order),
    CONSTRAINT fk_event_lineup_event FOREIGN KEY (event_id) REFERENCES events (event_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS event_sessions (
    session_id BIGINT      NOT NULL AUTO_INCREMENT,
    event_id   BIGINT      NOT NULL,
    start_date DATETIME    NOT NULL,
    end_date   DATETIME    NOT NULL,
    status     VARCHAR(30) NOT NULL,
    PRIMARY KEY (session_id),
    UNIQUE KEY uk_event_sessions_event_start (event_id, start_date),
    CONSTRAINT fk_event_sessions_event FOREIGN KEY (event_id) REFERENCES events (event_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS event_external_data (
    external_id                  VARCHAR(100)  NOT NULL,
    event_id                     BIGINT        NOT NULL,
    source_url                   VARCHAR(1000) NOT NULL,
    source_evidence              TEXT          NULL,
    checked_at                   DATE          NULL,
    reuse_permission             VARCHAR(100)  NULL,
    import_status                VARCHAR(30)   NOT NULL,
    missing_required_fields      JSON          NULL,
    image_asset_ref              VARCHAR(100)  NULL,
    image_attribution_text       VARCHAR(500)  NULL,
    image_license                VARCHAR(100)  NULL,
    image_license_url            VARCHAR(1000) NULL,
    image_source_page            VARCHAR(1000) NULL,
    external_offer_source        VARCHAR(100)  NULL,
    external_offer_url            VARCHAR(1000) NULL,
    external_starting_price      DECIMAL(12, 2) NULL,
    external_currency            VARCHAR(10)   NULL,
    external_availability        VARCHAR(30)   NULL,
    external_offer_note          TEXT          NULL,
    PRIMARY KEY (external_id),
    UNIQUE KEY uk_event_external_data_event (event_id),
    CONSTRAINT fk_event_external_data_event FOREIGN KEY (event_id) REFERENCES events (event_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookings (
    booking_id        BIGINT         NOT NULL AUTO_INCREMENT,
    user_id           BIGINT         NOT NULL,
    event_id          BIGINT         NOT NULL,
    booking_date      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    number_of_tickets INT            NOT NULL,
    total_amount      DECIMAL(12, 2) NOT NULL,
    booking_status    VARCHAR(30)    NOT NULL DEFAULT 'PENDING',
    expires_at        DATETIME       NULL,
    lock_token        VARCHAR(36)    NULL,
    ticket_ids        VARCHAR(128)   NULL,
    PRIMARY KEY (booking_id),
    CONSTRAINT fk_bookings_user  FOREIGN KEY (user_id)  REFERENCES users (user_id),
    CONSTRAINT fk_bookings_event FOREIGN KEY (event_id) REFERENCES events (event_id),
    INDEX idx_bookings_user (user_id),
    INDEX idx_bookings_status_expires (booking_status, expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tickets (
    ticket_id           BIGINT         NOT NULL AUTO_INCREMENT,
    event_id            BIGINT         NOT NULL,
    booking_id          BIGINT         NULL,
    ticket_type         VARCHAR(100)   NOT NULL,
    ticket_subtitle     VARCHAR(200)   NULL,
    seat_code           VARCHAR(30)    NULL,
    inventory_mode      VARCHAR(20)    NOT NULL DEFAULT 'RESERVED',
    row_label           VARCHAR(10)    NULL,
    seat_number         INT            NULL,
    price               DECIMAL(12, 2) NOT NULL,
    availability_status VARCHAR(30)    NOT NULL DEFAULT 'AVAILABLE',
    version             BIGINT         NOT NULL DEFAULT 0,
    PRIMARY KEY (ticket_id),
    CONSTRAINT fk_tickets_event   FOREIGN KEY (event_id)   REFERENCES events (event_id),
    CONSTRAINT fk_tickets_booking FOREIGN KEY (booking_id) REFERENCES bookings (booking_id),
    UNIQUE KEY uk_tickets_event_seat (event_id, seat_code),
    INDEX idx_tickets_event_status (event_id, availability_status),
    INDEX idx_tickets_booking (booking_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payments (
    payment_id         BIGINT         NOT NULL AUTO_INCREMENT,
    booking_id         BIGINT         NOT NULL,
    payment_method     VARCHAR(50)    NOT NULL,
    payment_date       DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    amount_paid        DECIMAL(12, 2) NOT NULL,
    transaction_status VARCHAR(30)    NOT NULL DEFAULT 'PENDING',
    idempotency_key    VARCHAR(64)    NOT NULL,
    PRIMARY KEY (payment_id),
    UNIQUE KEY uk_payments_idempotency (idempotency_key),
    CONSTRAINT fk_payments_booking FOREIGN KEY (booking_id) REFERENCES bookings (booking_id),
    INDEX idx_payments_booking (booking_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Initial Seed Data (Idempotent)
-- ----------------------------------------------------------------------------

INSERT IGNORE INTO users (user_id, name, email, password, phone_number, role)
VALUES 
    (1, 'Khang Nguyễn', 'hoangkhanggauss@gmail.com', '$2a$10$demoHashedPassword', '0912345678', 'ROLE_USER'),
    (2, 'Admin TicketFlow', 'admin@ticketflow.local', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '0900000001', 'ROLE_ADMIN'),
    (3, 'Organizer TicketFlow', 'organizer@ticketflow.local', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '0900000002', 'ROLE_ORGANIZER');

INSERT IGNORE INTO organizers (organizer_id, organization_name, contact_email, phone)
VALUES
    (1, 'Vie Channel · DatVietVAC', 'contact@datvietvac.vn', '19006408'),
    (2, 'Lune Production', 'info@luneproduction.com', '02838239968');

INSERT IGNORE INTO venues (venue_id, venue_name, address, city, capacity, facilities)
VALUES
    (1, 'SVĐ Quốc gia Mỹ Đình', 'Lê Đức Thọ, Nam Từ Liêm', 'Hà Nội', 40000, '360 Stage, Sound L-Acoustics, Parking'),
    (2, 'Nhà hát TP. Hồ Chí Minh', '7 Công Trường Lam Sơn, Quận 1', 'TP. Hồ Chí Minh', 500, 'Air Conditioning, Acoustic Hall');

INSERT IGNORE INTO events (event_id, venue_id, organizer_id, title, description, category, start_date, end_date, status)
VALUES
    (1, 1, 1, 'Anh Trai Say Hi Concert 2026 — Đêm Chung Kết', 'Đêm nhạc quy tụ 30 nghệ sĩ với sân khấu 360 độ quy mô hơn 35.000 khán giả.', 'Âm nhạc', '2026-12-14 19:30:00', '2026-12-14 23:00:00', 'UPCOMING'),
    (2, 2, 2, 'À Ố Show — Lune Production', 'Vở xiếc tre đương đại kết hợp âm nhạc dân tộc sống động.', 'Sân khấu', '2026-12-18 18:00:00', '2026-12-18 19:30:00', 'UPCOMING');

INSERT IGNORE INTO tickets (ticket_id, event_id, booking_id, ticket_type, seat_code, price, availability_status, version)
VALUES
    (1, 1, NULL, 'VIP SEATED B', 'D10', 1850000.00, 'AVAILABLE', 0),
    (2, 1, NULL, 'VIP SEATED B', 'D11', 1850000.00, 'AVAILABLE', 0),
    (3, 1, NULL, 'VIP SEATED B', 'D12', 1850000.00, 'AVAILABLE', 0),
    (4, 1, NULL, 'VIP SEATED B', 'D13', 1850000.00, 'AVAILABLE', 0),
    (5, 1, NULL, 'SVIP STANDING A', 'SA-01', 2500000.00, 'AVAILABLE', 0),
    (6, 2, NULL, 'Ooh! Zone', 'O-01', 1250000.00, 'AVAILABLE', 0);

-- Review data is imported as public event records, but external offers are kept
-- separate from this application's tickets and payment inventory.
-- Event/venue/organizer IDs 300001+, 200001+, and 100001+ are reserved for this seed.

-- Imported from discovery-enrichment-review.json; rerunnable via deterministic IDs and INSERT IGNORE.
-- Unknown capacities and organizer emails remain NULL; no ticket inventory is fabricated.
INSERT IGNORE INTO organizers (organizer_id, organization_name, contact_email, phone) VALUES
    (100001, 'Vie Channel', NULL, NULL),
    (100002, 'MasterD Entertainment', NULL, NULL),
    (100003, 'VIET VISION', NULL, NULL),
    (100004, 'Những Thành Phố Mơ Màng (NTPMM)', NULL, NULL),
    (100005, 'Bến Thành', NULL, NULL),
    (100006, 'Đan Music', NULL, NULL),
    (100007, 'GIAI ĐIỆU XANH', NULL, NULL),
    (100008, 'Applewood', NULL, NULL),
    (100009, 'Viet Vision', NULL, NULL),
    (100010, 'Tinh Hà ''Say Hi'' Concert', NULL, NULL),
    (100011, 'YeaH1', NULL, NULL),
    (100012, 'iME Vietnam', NULL, NULL),
    (100013, 'Nhạc viện Thành phố Hồ Chí Minh', NULL, NULL),
    (100014, 'Ho Chi Minh City Ballet Symphony Orchestra and Opera', NULL, NULL),
    (100015, 'ANTERNATION JSC - RAVOLUTION ASIA', NULL, NULL),
    (100016, 'LYTHI Auction', NULL, NULL),
    (100017, 'PiaNhissimo', NULL, NULL),
    (100018, 'Nhà hát Giao hưởng Nhạc Vũ kịch TP. Hồ Chí Minh', NULL, NULL),
    (100019, 'ISE - International Solution for Event', NULL, NULL),
    (100020, 'Golden Space Entertainment', NULL, NULL),
    (100021, 'SALON LYTHI', NULL, '+84 33 578 5555'),
    (100022, 'IDÉCAF và Hội Hữu nghị Việt - Pháp TP.HCM', NULL, NULL),
    (100023, 'BIGSHOW MACAO ENTERTAINMENT', NULL, NULL),
    (100024, 'The Starry', NULL, NULL),
    (100025, 'VieChannel - DatVietVAC Group Holdings & Nghệ Sỹ HIEUTHUHAI', NULL, NULL),
    (100026, 'iMe', NULL, NULL),
    (100027, 'SS LABEL', NULL, NULL),
    (100028, 'SPO (Saigon Philharmonic Orchestra)', NULL, NULL),
    (100029, 'Đức Trí Records - Bến Thành - AURA - Interstella', NULL, NULL),
    (100030, 'BTC Ánh Sao Đêm', NULL, NULL),
    (100031, 'Warner Music Vietnam', NULL, NULL),
    (100032, 'JS Media', NULL, NULL),
    (100033, 'Saigon International Guitar Festival', NULL, NULL),
    (100034, 'Chốn... Tìm Show', NULL, NULL),
    (100035, 'Impressivo Klaviere & Flugel', NULL, NULL),
    (100036, 'TJ COMMUNICATIONS', NULL, NULL),
    (100037, 'BLACK SWAN LABEL', NULL, NULL),
    (100038, 'Nguyễn Hào Quang', NULL, NULL),
    (100039, 'BnD Media', NULL, NULL),
    (100040, 'Soul Institute of Arts', NULL, NULL);

INSERT IGNORE INTO venues (venue_id, venue_name, address, city, capacity, facilities) VALUES
    (200001, 'Công Viên Sáng Tạo (Creative Park)', 'Lương Định Của, Phường An Khánh, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200002, 'SECC', '799 Đường Nguyễn Văn Linh, KĐT Phú Mỹ Hưng, Phường Tân Mỹ, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200003, 'Rạp xiếc và Biểu diễn đa năng Phú Thọ', 'Đường Lữ Gia, Phường Phú Thọ, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200004, 'Trung Tâm Hội Chợ & Triển Lãm Sài Gòn (SECC)', 'Số 799 Nguyễn Văn Linh, Phường Tân Mỹ, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200005, 'Lầu 3, Nhà hát Bến Thành', 'Số 6 Mạc Đĩnh Chi, Phường Sài Gòn, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200006, 'Đan Music', '12Bis Nguyễn Huệ, Phường Sài Gòn, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200007, 'Nhà Hát Hòa Bình', '240 Đường 3/2, Phường Hòa Hưng, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200008, 'Vạn Phúc City', 'Khu đô thị Vạn Phúc, Phường Hiệp Bình, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200009, 'Lầu 1, Nhà hát Bến Thành', 'Số 6 Mạc Đĩnh Chi, Phường Sài Gòn, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200010, 'Capital Theater', '212 Lý Chính Thắng, Phường Nhiêu Lộc, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200011, 'The Global City', 'Đường Đỗ Xuân Hợp, Phường Bình Trưng, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200012, 'The Global City', 'Đường Đỗ Xuân Hợp, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200013, 'Nhà thi đấu Quân khu 7', '202 Hoàng Văn Thụ, Phường 9, Quận Tân Bình, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200014, 'Nhạc viện Thành phố Hồ Chí Minh', '112 Nguyễn Du, Phường Bến Thành, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200015, 'Ho Chi Minh City Opera House', '7 Công trường Lam Sơn, Phường Bến Nghé, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200016, 'Khu đô thị Vạn Phúc', 'Khu đô thị Vạn Phúc, Quận Thủ Đức, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200017, 'Thành phố Hồ Chí Minh', 'Thành phố Hồ Chí Minh, Quận Thủ Đức, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200018, 'Salon LYTHI Auction', '8 Nguyễn Bỉnh Khiêm, Phường Đa Kao, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200019, 'Bình Minh Art Gallery', '29A Ngô Thời Nhiệm, Phường Xuân Hòa, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200020, 'Nhà hát Giao hưởng Nhạc Vũ kịch TP. Hồ Chí Minh', 'Số 7 Công trường Lam Sơn, Phường Sài Gòn, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200021, 'Vạn Phúc City', '375 Quốc Lộ 13, Phường Hiệp Bình, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200022, 'Nhà Hát Quân Đội', '140 Cộng Hòa, Phường Tân Sơn Nhất, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200023, 'Khu Đô Thị Vạn Phúc City - Sân số 2', 'Khu Đô Thị Vạn Phúc, Phường Hiệp Bình, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200024, 'Nhà hát Giao hưởng Nhạc Vũ kịch TP. Hồ Chí Minh', 'Số 7 Công trường Lam Sơn, Quận 1, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200025, 'Salon LYTHI Auction', '2 Nguyễn Bỉnh Khiêm, Phường Bến Nghé, Quận 1, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200026, 'IDÉCAF - Viện Trao đổi Văn hóa với Pháp', '31 Thái Văn Lung, Phường Bến Nghé, Quận 1, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200027, 'Nhà Thi Đấu Quân Khu 7', '202 Đường Hoàng Văn Thụ, Phường Đức Nhuận, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200028, 'Nhà Thi Đấu Phú Thọ', 'Số 1, Đường Lữ Gia, Phường Phú Thọ, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200029, 'Military Zone 7 Indoor Sports Complex', '202 Hoàng Văn Thụ, Phường 9, Quận Phú Nhuận, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200030, 'THE GLOBAL CITY', 'Đường Đỗ Xuân Hợp, Phường An Phú, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200031, 'Nhà Hát Hòa Bình', '240 Đường 3 Tháng 2, Phường 12, Quận 10, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200032, 'Nhà thi đấu Quân Khu 7', '202 Hoàng Văn Thụ, Phường 09, Quận Phú Nhuận, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200033, 'Nhà Thiếu Nhi Thủ Đức', '281 Võ Văn Ngân, Phường Linh Chiểu, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200034, 'Trung Tâm Hội Chợ và Triển Lãm Sài Gòn SECC', '799 Đường Nguyễn Văn Linh, Phường Tân Phú, Quận 7, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200035, 'Nhà Thi Đấu Quân Khu 7', '202 Đường Hoàng Văn Thụ, Phường 9, Quận Phú Nhuận, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200036, 'Nhạc Viện TP.HCM - Ho Chi Minh City Conservatory of Music', '112 Nguyễn Du, Phường Bến Thành, Quận 1, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200037, 'Nhà Văn Hóa Thanh Niên', '4 Phạm Ngọc Thạch, Phường Bến Nghé, Quận 1, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200038, 'Grand Marina', 'Số 2 Tôn Đức Thắng, Phường Bến Nghé, Quận 1, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200039, 'Nhà Thi Đấu Nguyễn Du', '116 Nguyễn Du, Phường Bến Thành, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200040, 'Nhà Thi Đấu Phú Thọ', 'Số 1 Lữ Gia, Phường Phú Thọ, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200041, 'Harmony Music', '15 Nguyễn Quý Cảnh, Khu đô thị An Phú An Khánh, Phường Bình Trưng, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200042, 'SECC Ngoài Trời', '799 Đường Nguyễn Văn Linh, Phường Tân Mỹ, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200043, 'Nhà Thi Đấu Tân Bình', '448 Hoàng Văn Thụ, Phường 4, Quận Tân Bình, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL),
    (200044, 'Nhà hát Đại học Văn hóa TP.HCM', '51 Quốc Hương, Phường An Khánh, Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', NULL, NULL);

INSERT IGNORE INTO events (event_id, venue_id, organizer_id, title, description, category, start_date, end_date, status, image_url, featured, hot_rank) VALUES
    (300001, 200001, 100001, 'SAY HI 2027', NULL, 'Âm nhạc', '2026-12-26 19:00:00', '2026-12-26 23:00:00', 'UPCOMING', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7a/Concert_2019.jpg/1280px-Concert_2019.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300002, 200002, 100002, 'BẢN TÂM - QUANG HÙNG MASTERD THE INITIAL FANCON', NULL, 'Âm nhạc', '2027-01-09 18:00:00', '2027-01-09 22:00:00', 'UPCOMING', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Audience_applauding_Cud_live_on_stage.jpg/960px-Audience_applauding_Cud_live_on_stage.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300003, 200003, 100003, 'HÀ ANH TUẤN EXCLUSIVE CONCERT "CIRCUS OF FRIENDS"', NULL, 'Âm nhạc', '2026-12-17 20:00:00', '2026-12-17 22:00:00', 'UPCOMING', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300004, 200004, 100004, '[TP.HCM] Những Thành Phố Mơ Màng Year End 2026', NULL, 'Âm nhạc', '2026-12-12 16:00:00', '2026-12-12 22:30:00', 'UPCOMING', 'https://upload.wikimedia.org/wikipedia/commons/3/30/BAALS_Music_Festival_2014_-_Crowd.png', 0, NULL),
    (300005, 200005, 100005, '[BẾN THÀNH] Đêm nhạc Mew Amazing - 14 Casper - Bon Nghiêm', NULL, 'Âm nhạc', '2026-12-10 20:00:00', '2026-12-10 22:00:00', 'UPCOMING', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300006, 200006, 100006, '[ĐAN] Đêm nhạc VƯƠNG ANH TÚ - TÙNG MINT', NULL, 'Âm nhạc', '2026-12-11 20:30:00', '2026-12-11 23:30:00', 'UPCOMING', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300007, 200007, 100007, 'LIVESHOW 35 NĂM: DÒNG CHẢY THANH ÂM', NULL, 'Âm nhạc', '2027-01-10 19:30:00', '2027-01-10 22:30:00', 'UPCOMING', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300008, 200005, 100005, 'Phan Mạnh Quỳnh - Bùi Lan Hương', NULL, 'Âm nhạc', '2026-12-04 20:00:00', '2026-12-04 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300009, 200008, 100008, '2026 Annyeong Ho Chi Minh City Music Festival', NULL, 'Lễ hội âm nhạc', '2026-11-29 18:00:00', '2026-11-29 20:00:00', 'COMPLETED', 'https://upload.wikimedia.org/wikipedia/commons/3/30/BAALS_Music_Festival_2014_-_Crowd.png', 0, NULL),
    (300010, 200009, 100005, 'Hồ Văn Cường: Bước', NULL, 'Âm nhạc', '2026-11-28 19:00:00', '2026-11-28 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300011, 200006, 100006, 'Đàm Vĩnh Hưng - Cảm ơn thanh xuân', NULL, 'Âm nhạc', '2026-11-27 20:30:00', '2026-11-27 23:30:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300012, 200010, 100009, 'LIVE CONCERT QVTH XV', NULL, 'Âm nhạc', '2026-11-14 20:00:00', '2026-11-14 23:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300013, 200008, 100010, 'Tinh Hà ''Say Hi'' Concert', NULL, 'Âm nhạc', '2026-10-17 19:00:00', '2026-10-17 23:00:00', 'COMPLETED', 'https://upload.wikimedia.org/wikipedia/commons/3/30/BAALS_Music_Festival_2014_-_Crowd.png', 0, NULL),
    (300014, 200011, 100011, 'Concert Anh Trai Vượt Ngàn Chông Gai 2026 - Day 1 & Day 2', NULL, 'Âm nhạc', '2026-10-18 19:00:00', '2026-10-18 23:59:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300015, 200012, 100003, 'Hà Anh Tuấn Live Concert Sketch a Rose - Sài Gòn 2025', NULL, 'Âm nhạc', '2025-03-09 20:00:00', '2025-03-09 23:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300016, 200013, 100012, '2024 KIM JAE JOONG Special J-Party Fan Concert ''I''M TWENTY'' in Vietnam', NULL, 'Âm nhạc', '2024-04-27 18:00:00', '2024-04-27 21:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300017, 200014, 100013, 'Concert The Love Within - Nhạc viện HCM', NULL, 'Âm nhạc', '2024-05-06 19:30:00', '2024-05-06 21:15:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300018, 200015, 100014, 'HBSO Christmas Concert', NULL, 'Âm nhạc', '2023-12-21 20:00:00', '2023-12-21 23:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300019, 200016, 100015, 'PEPSI presents RAVOLUTION Music Festival (RAVO-X Edition)', NULL, 'Lễ hội âm nhạc', '2023-12-03 15:00:00', '2023-12-03 23:00:00', 'COMPLETED', 'https://upload.wikimedia.org/wikipedia/commons/3/30/BAALS_Music_Festival_2014_-_Crowd.png', 0, NULL),
    (300020, 200017, 100015, 'CLEAR presents WATERA FESTIVAL 2023 - Sat 29.07.2023', NULL, 'Lễ hội âm nhạc', '2023-07-29 15:00:00', '2023-07-29 23:00:00', 'COMPLETED', 'https://upload.wikimedia.org/wikipedia/commons/3/30/BAALS_Music_Festival_2014_-_Crowd.png', 0, NULL),
    (300021, 200018, 100016, 'APPASSIONATA: Classical Music Concert', NULL, 'Âm nhạc', '2023-03-19 18:30:00', '2023-03-19 21:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300022, 200019, 100017, 'CONCERT THE COLORS OF TIME', NULL, 'Âm nhạc', '2026-11-21 19:00:00', '2026-11-21 21:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300023, 200020, 100018, 'HBSO: RARE MASTERPIECES by GREAT ROMANTIC COMPOSERS', NULL, 'Âm nhạc', '2026-11-22 20:00:00', '2026-11-22 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300024, 200021, 100019, 'SAO CONCERT TRẠM 3 - THE STARDOM MUSIC FESTIVAL', NULL, 'Lễ hội âm nhạc', '2026-10-10 09:00:00', '2026-10-10 23:00:00', 'COMPLETED', 'https://upload.wikimedia.org/wikipedia/commons/3/30/BAALS_Music_Festival_2014_-_Crowd.png', 0, NULL),
    (300025, 200020, 100018, 'HBSO: A NIGHT OF VIRTUOSO CONCERTOS', NULL, 'Âm nhạc', '2026-10-10 20:00:00', '2026-10-10 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300026, 200022, 100020, '2026 WHIB FAN CONCERT IN HO CHI MINH', NULL, 'Âm nhạc', '2026-09-19 18:00:00', '2026-09-19 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300027, 200023, 100001, '"SAY HI" PLAYHITS - Live Concert, thuộc Vũ Trụ "Say Hi"', NULL, 'Âm nhạc', '2026-09-13 19:00:00', '2026-09-13 23:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300028, 200024, 100018, '[HBSO] A NIGHT OF MOZART & RACHMANINOV', NULL, 'Âm nhạc', '2023-06-09 20:00:00', '2023-06-09 23:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300029, 200025, 100021, 'Hoà nhạc kèn gỗ: MAGIC IN THE WIND', NULL, 'Âm nhạc', '2023-05-20 19:00:00', '2023-05-20 21:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300030, 200026, 100022, 'Chương trình âm nhạc thính phòng "Tuyển tập âm nhạc Pháp"', NULL, 'Âm nhạc', '2023-07-12 20:00:00', '2023-07-12 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300031, 200005, 100005, '[BẾN THÀNH] Đêm nhạc 14 Casper - K.O - Bon Nghiêm', NULL, 'Âm nhạc', '2026-11-25 20:00:00', '2026-11-25 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300032, 200027, 100023, 'U-KNOW PROJECT 26 : SCENE#1 in HO CHI MINH CITY', NULL, 'Âm nhạc', '2026-09-19 18:00:00', '2026-09-19 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300033, 200009, 100024, 'The Starry: TRINITY SHOW - Hoàng Tôn - Hà An Huy - OSAD', NULL, 'Âm nhạc', '2026-09-15 20:00:00', '2026-09-15 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300034, 200028, 100025, 'MẮT NHẮM MẮT MỞ CONCERT', NULL, 'Âm nhạc', '2026-08-01 19:00:00', '2026-08-01 21:30:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300035, 200028, 100025, 'MẮT NHẮM MẮT MỞ CONCERT - DAY 2', NULL, 'Âm nhạc', '2026-08-02 19:00:00', '2026-08-02 21:30:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300036, 200029, 100026, '2024 CHANYEOL LIVE TOUR: 都市風景 (City-scape) in HO CHI MINH', NULL, 'Âm nhạc', '2024-09-28 19:00:00', '2024-09-28 21:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300037, 200030, 100027, 'SOOBIN LIVE CONCERT: ALL-ROUNDER THE FINAL', NULL, 'Âm nhạc', '2025-11-29 20:00:00', '2025-11-29 23:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300038, 200031, 100028, 'HỒ CHÍ MINH - THE MUSIC OF ABBA | ARRIVAL FROM SWEDEN', NULL, 'Âm nhạc', '2024-10-05 20:00:00', '2024-10-05 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300039, 200032, 100029, 'LIVE CONCERT ĐỨC TRÍ - CÓ ĐÔI LẦN', NULL, 'Âm nhạc', '2024-10-05 19:00:00', '2024-10-05 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300040, 200033, 100030, 'LIVE CONCERT: ÁNH SAO ĐÊM', NULL, 'Âm nhạc', '2026-01-31 19:30:00', '2026-01-31 22:30:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300041, 200034, 100031, '[TP.HCM] Vũ. - "Bảo Tàng của Nuối Tiếc" Live Concert 2024', NULL, 'Âm nhạc', '2024-10-12 20:00:00', '2024-10-12 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300042, 200035, 100032, '20TH ANNIVERSARY 2024 KIM JAE JOONG ASIA TOUR CONCERT "FLOWER GARDEN" IN VIETNAM', NULL, 'Âm nhạc', '2024-09-14 18:00:00', '2024-09-14 21:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300043, 200036, 100033, 'Saigon International Guitar Festival 2024', NULL, 'Lễ hội âm nhạc', '2024-09-01 17:00:00', '2024-09-01 20:00:00', 'COMPLETED', 'https://upload.wikimedia.org/wikipedia/commons/3/30/BAALS_Music_Festival_2014_-_Crowd.png', 0, NULL),
    (300044, 200024, 100018, '[HBSO] TCHAIKOVSKY SYMPHONY NO. 6 “PATHÉTIQUE”', NULL, 'Âm nhạc', '2024-04-20 20:00:00', '2024-04-20 23:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300045, 200037, 100034, '[SG] CHỐN... TÌM SHOW VŨ CÁT TƯỜNG | "TỪNG LÀ"..."NGƯỜI BÌNH THƯỜNG"', NULL, 'Âm nhạc', '2024-09-19 20:00:00', '2024-09-19 22:30:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300046, 200038, 100035, 'HCM Hoà nhạc và trải nghiệm kim cương ngày Phụ Nữ - Mademoiselle 12/10/2024', NULL, 'Âm nhạc', '2024-10-12 19:00:00', '2024-10-12 21:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300047, 200024, 100018, '[HBSO] A NIGHT OF FAMOUS ITALIAN ARIAS', NULL, 'Âm nhạc', '2024-03-09 20:00:00', '2024-03-09 23:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300048, 200039, 100036, 'Tiffany Young: Edge of Calm Tour in Ho Chi Minh City', NULL, 'Âm nhạc', '2026-10-17 18:00:00', '2026-10-17 20:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300049, 200023, 100001, 'Tinh Hà "Say Hi" Concert - Đêm 2', NULL, 'Âm nhạc', '2026-10-18 19:00:00', '2026-10-18 23:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300050, 200040, 100037, '''GIỮA MỘT VẠN TOUR (MỞ RỘNG)'' - PHÙNG KHÁNH LINH | CHAPTER 5: LIVE EXPERIENCE IN HCMC', NULL, 'Âm nhạc', '2026-10-17 19:00:00', '2026-10-17 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300051, 200041, 100038, 'TRĂNG SAY - A Mid-Autumn Piano Concert', NULL, 'Âm nhạc', '2026-09-25 19:00:00', '2026-09-25 21:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300052, 200009, 100024, 'The Starry: VOCAL NIGHT', NULL, 'Âm nhạc', '2026-09-12 20:00:00', '2026-09-12 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300053, 200020, 100018, 'HBSO: A NIGHT OF TCHAIKOVSKY', NULL, 'Âm nhạc', '2026-09-26 20:00:00', '2026-09-26 22:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300054, 200042, 100036, 'EXO PLANET #6 - EXhOrizon in HO CHI MINH CITY', NULL, 'Âm nhạc', '2026-04-25 18:30:00', '2026-04-25 20:30:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300055, 200043, 100039, 'JESSICA''S REFLECTIONS CONCERT TOUR IN HO CHI MINH CITY 2026', NULL, 'Âm nhạc', '2026-04-18 18:00:00', '2026-04-18 21:00:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL),
    (300056, 200044, 100040, 'MUSIC IN THE DARK 2026 | TRỜI CỦA TA! ĐẤT CỦA TA!', NULL, 'Âm nhạc', '2026-09-13 19:00:00', '2026-09-13 21:30:00', 'COMPLETED', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Live_Concert_GRAVITY.jpg/960px-Live_Concert_GRAVITY.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', 0, NULL);

INSERT IGNORE INTO event_lineup (event_id, lineup_order, artist_name) VALUES
    (300002, 0, 'Quang Hùng MasterD'),
    (300003, 0, 'Hà Anh Tuấn'),
    (300006, 0, 'Vương Anh Tú'),
    (300006, 1, 'Tùng Mint'),
    (300008, 0, 'Phan Mạnh Quỳnh'),
    (300008, 1, 'Bùi Lan Hương'),
    (300010, 0, 'Hồ Văn Cường'),
    (300011, 0, 'Đàm Vĩnh Hưng'),
    (300013, 0, 'Tinh Hà'),
    (300015, 0, 'Hà Anh Tuấn'),
    (300016, 0, 'Kim Jae Joong'),
    (300026, 0, 'WHIB'),
    (300031, 0, '14 Casper'),
    (300031, 1, 'K.O'),
    (300031, 2, 'Bon Nghiêm'),
    (300032, 0, 'U-KNOW'),
    (300033, 0, 'Hoàng Tôn'),
    (300033, 1, 'Hà An Huy'),
    (300033, 2, 'OSAD'),
    (300034, 0, 'HIEUTHUHAI'),
    (300035, 0, 'HIEUTHUHAI'),
    (300036, 0, 'CHANYEOL'),
    (300037, 0, 'SOOBIN'),
    (300039, 0, 'Đức Trí'),
    (300041, 0, 'Vũ.'),
    (300042, 0, 'Kim Jae Joong'),
    (300045, 0, 'Vũ Cát Tường'),
    (300048, 0, 'Tiffany Young'),
    (300050, 0, 'Phùng Khánh Linh'),
    (300051, 0, 'Nguyễn Hào Quang'),
    (300054, 0, 'EXO'),
    (300055, 0, 'Jessica');

INSERT IGNORE INTO event_sessions (event_id, start_date, end_date, status) VALUES
    (300001, '2026-12-26 19:00:00', '2026-12-26 23:00:00', 'SCHEDULED'),
    (300002, '2027-01-09 18:00:00', '2027-01-09 22:00:00', 'SCHEDULED'),
    (300003, '2026-12-17 20:00:00', '2026-12-17 22:00:00', 'SCHEDULED'),
    (300004, '2026-12-12 16:00:00', '2026-12-12 22:30:00', 'SCHEDULED'),
    (300005, '2026-12-10 20:00:00', '2026-12-10 22:00:00', 'SCHEDULED'),
    (300006, '2026-12-11 20:30:00', '2026-12-11 23:30:00', 'SCHEDULED'),
    (300007, '2027-01-10 19:30:00', '2027-01-10 22:30:00', 'SCHEDULED'),
    (300008, '2026-12-04 20:00:00', '2026-12-04 22:00:00', 'COMPLETED'),
    (300009, '2026-11-29 18:00:00', '2026-11-29 20:00:00', 'COMPLETED'),
    (300010, '2026-11-28 19:00:00', '2026-11-28 22:00:00', 'COMPLETED'),
    (300011, '2026-11-27 20:30:00', '2026-11-27 23:30:00', 'COMPLETED'),
    (300012, '2026-11-14 20:00:00', '2026-11-14 23:00:00', 'COMPLETED'),
    (300013, '2026-10-17 19:00:00', '2026-10-17 23:00:00', 'COMPLETED'),
    (300014, '2026-10-18 19:00:00', '2026-10-18 23:59:00', 'COMPLETED'),
    (300015, '2025-03-09 20:00:00', '2025-03-09 23:00:00', 'COMPLETED'),
    (300016, '2024-04-27 18:00:00', '2024-04-27 21:00:00', 'COMPLETED'),
    (300017, '2024-05-06 19:30:00', '2024-05-06 21:15:00', 'COMPLETED'),
    (300018, '2023-12-21 20:00:00', '2023-12-21 23:00:00', 'COMPLETED'),
    (300019, '2023-12-03 15:00:00', '2023-12-03 23:00:00', 'COMPLETED'),
    (300020, '2023-07-29 15:00:00', '2023-07-29 23:00:00', 'COMPLETED'),
    (300021, '2023-03-19 18:30:00', '2023-03-19 21:00:00', 'COMPLETED'),
    (300022, '2026-11-21 19:00:00', '2026-11-21 21:00:00', 'COMPLETED'),
    (300023, '2026-11-22 20:00:00', '2026-11-22 22:00:00', 'COMPLETED'),
    (300024, '2026-10-10 09:00:00', '2026-10-10 23:00:00', 'COMPLETED'),
    (300025, '2026-10-10 20:00:00', '2026-10-10 22:00:00', 'COMPLETED'),
    (300026, '2026-09-19 18:00:00', '2026-09-19 22:00:00', 'COMPLETED'),
    (300027, '2026-09-13 19:00:00', '2026-09-13 23:00:00', 'COMPLETED'),
    (300028, '2023-06-09 20:00:00', '2023-06-09 23:00:00', 'COMPLETED'),
    (300029, '2023-05-20 19:00:00', '2023-05-20 21:00:00', 'COMPLETED'),
    (300030, '2023-07-12 20:00:00', '2023-07-12 22:00:00', 'COMPLETED'),
    (300031, '2026-11-25 20:00:00', '2026-11-25 22:00:00', 'COMPLETED'),
    (300032, '2026-09-19 18:00:00', '2026-09-19 22:00:00', 'COMPLETED'),
    (300033, '2026-09-15 20:00:00', '2026-09-15 22:00:00', 'COMPLETED'),
    (300034, '2026-08-01 19:00:00', '2026-08-01 21:30:00', 'COMPLETED'),
    (300035, '2026-08-02 19:00:00', '2026-08-02 21:30:00', 'COMPLETED'),
    (300036, '2024-09-28 19:00:00', '2024-09-28 21:00:00', 'COMPLETED'),
    (300037, '2025-11-29 20:00:00', '2025-11-29 23:00:00', 'COMPLETED'),
    (300038, '2024-10-05 20:00:00', '2024-10-05 22:00:00', 'COMPLETED'),
    (300039, '2024-10-05 19:00:00', '2024-10-05 22:00:00', 'COMPLETED'),
    (300040, '2026-01-31 19:30:00', '2026-01-31 22:30:00', 'COMPLETED'),
    (300041, '2024-10-12 20:00:00', '2024-10-12 22:00:00', 'COMPLETED'),
    (300042, '2024-09-14 18:00:00', '2024-09-14 21:00:00', 'COMPLETED'),
    (300043, '2024-09-01 17:00:00', '2024-09-01 20:00:00', 'COMPLETED'),
    (300044, '2024-04-20 20:00:00', '2024-04-20 23:00:00', 'COMPLETED'),
    (300045, '2024-09-19 20:00:00', '2024-09-19 22:30:00', 'COMPLETED'),
    (300046, '2024-10-12 19:00:00', '2024-10-12 21:00:00', 'COMPLETED'),
    (300047, '2024-03-09 20:00:00', '2024-03-09 23:00:00', 'COMPLETED'),
    (300048, '2026-10-17 18:00:00', '2026-10-17 20:00:00', 'COMPLETED'),
    (300049, '2026-10-18 19:00:00', '2026-10-18 23:00:00', 'COMPLETED'),
    (300050, '2026-10-17 19:00:00', '2026-10-17 22:00:00', 'COMPLETED'),
    (300051, '2026-09-25 19:00:00', '2026-09-25 21:00:00', 'COMPLETED'),
    (300052, '2026-09-12 20:00:00', '2026-09-12 22:00:00', 'COMPLETED'),
    (300053, '2026-09-26 20:00:00', '2026-09-26 22:00:00', 'COMPLETED'),
    (300054, '2026-04-25 18:30:00', '2026-04-25 20:30:00', 'COMPLETED'),
    (300055, '2026-04-18 18:00:00', '2026-04-18 21:00:00', 'COMPLETED'),
    (300056, '2026-09-13 19:00:00', '2026-09-13 21:30:00', 'COMPLETED');

-- External Ticketbox prices are provenance only; they are not inserted into tickets.
INSERT IGNORE INTO event_external_data (external_id, event_id, source_url, source_evidence, checked_at, reuse_permission, import_status, missing_required_fields, image_asset_ref, image_attribution_text, image_license, image_license_url, image_source_page, external_offer_source, external_offer_url, external_starting_price, external_currency, external_availability, external_offer_note) VALUES
    ('ticketbox:26866', 300001, 'https://ticketbox.vn/say-hi-2027-26866', 'Ticketbox page JSON-LD Event: title, start/end timestamps, location, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', NULL, 'Concert 2019 — Veyracomusies, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Concert_2019.jpg', 'Ticketbox', 'https://ticketbox.vn/say-hi-2027-26866', 800000.00, 'VND', 'InStock', 'Displayed by the external ticketing platform; not this application''s ticket price or inventory.'),
    ('ticketbox:26898', 300002, 'https://ticketbox.vn/quang-hung-the-initial-fancon-26898', 'Ticketbox page JSON-LD Event: title, start/end timestamps, location, organizer and aggregate offer; performer name is present in the event title.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', NULL, 'Audience applauding Cud live on stage — Thomas Eagle, CC BY-SA 3.0, via Wikimedia Commons', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/', 'https://commons.wikimedia.org/wiki/File:Audience_applauding_Cud_live_on_stage.jpg', 'Ticketbox', 'https://ticketbox.vn/quang-hung-the-initial-fancon-26898', 497997.00, 'VND', 'InStock', 'Displayed by the external ticketing platform; not this application''s ticket price or inventory.'),
    ('ticketbox:26766', 300003, 'https://ticketbox.vn/circus-of-friends-26766', 'Ticketbox page JSON-LD Event: title, start/end timestamps, location, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', NULL, 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/circus-of-friends-26766', 1200000.00, 'VND', 'InStock', 'Displayed by the external ticketing platform; not this application''s ticket price or inventory.'),
    ('ticketbox:26646', 300004, 'https://ticketbox.vn/ntpmm-year-end-saigon-2026-26646', 'Ticketbox page JSON-LD Event: title, start/end timestamps, location, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', NULL, 'BAALS Music Festival 2014 - Crowd — Abffw, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:BAALS_Music_Festival_2014_-_Crowd.png', 'Ticketbox', 'https://ticketbox.vn/ntpmm-year-end-saigon-2026-26646', 499000.00, 'VND', 'InStock', 'Displayed by the external ticketing platform; not this application''s ticket price or inventory.'),
    ('ticketbox:26780', 300005, 'https://ticketbox.vn/ben-thanh-mew-casper-bon-nghiem-26780', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/ben-thanh-mew-casper-bon-nghiem-26780', 300000.00, 'VND', 'InStock', 'External listing price only; not this application''s ticket inventory.'),
    ('ticketbox:26911', 300006, 'https://ticketbox.vn/dem-nhac-vuong-anh-tu-tung-mint-26911', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/dem-nhac-vuong-anh-tu-tung-mint-26911', 600000.00, 'VND', 'InStock', 'External listing price only; not this application''s ticket inventory.'),
    ('ticketbox:26685', 300007, 'https://ticketbox.vn/dong-chay-thanh-am-26685', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/dong-chay-thanh-am-26685', 400000.00, 'VND', 'InStock', 'External listing price only; not this application''s ticket inventory.'),
    ('ticketbox:26812', 300008, 'https://ticketbox.vn/phan-manh-quynh-bui-lan-huong-26812', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/phan-manh-quynh-bui-lan-huong-26812', 300000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26757', 300009, 'https://ticketbox.vn/2026-annyeong-ho-chi-minh-city-music-festival-26757', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'festival', 'BAALS Music Festival 2014 - Crowd — Abffw, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:BAALS_Music_Festival_2014_-_Crowd.png', 'Ticketbox', 'https://ticketbox.vn/2026-annyeong-ho-chi-minh-city-music-festival-26757', 1800000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26679', 300010, 'https://ticketbox.vn/liveshow-ho-van-cuong-buoc-26679', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/liveshow-ho-van-cuong-buoc-26679', 800000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26872', 300011, 'https://ticketbox.vn/dem-nhac-cam-on-thanh-xuan-by-danmusic-26872', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/dem-nhac-cam-on-thanh-xuan-by-danmusic-26872', 600000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26686', 300012, 'https://ticketbox.vn/liveconcert-qvth-xv-26686', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/liveconcert-qvth-xv-26686', 1200000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26508', 300013, 'https://ticketbox.vn/tinh-ha-say-hi-concert-26508', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'festival', 'BAALS Music Festival 2014 - Crowd — Abffw, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:BAALS_Music_Festival_2014_-_Crowd.png', 'Ticketbox', 'https://ticketbox.vn/tinh-ha-say-hi-concert-26508', 800000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26416', 300014, 'https://ticketbox.vn/concert-anh-trai-vuot-ngan-chong-gai-2026-day-1-day-2-26416', 'Ticketbox event page JSON-LD provides one date; title covers Day 1 and Day 2, so the exact two-day schedule needs confirmation.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail","sessions.confirmationForDay1AndDay2"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/concert-anh-trai-vuot-ngan-chong-gai-2026-day-1-day-2-26416', 1000000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:23589', 300015, 'https://ticketbox.vn/ha-anh-tuan-live-concert-sketch-a-rose-sai-gon-2025-23589', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/ha-anh-tuan-live-concert-sketch-a-rose-sai-gon-2025-23589', 1500000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:89755', 300016, 'https://ticketbox.vn/2024-kim-jae-joong-special-j-party-fan-concert-im-twenty-in-vietnam-89755-89755', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/2024-kim-jae-joong-special-j-party-fan-concert-im-twenty-in-vietnam-89755-89755', 1500000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:89933', 300017, 'https://ticketbox.vn/concert-the-love-within-nhac-vien-hcm-89933', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/concert-the-love-within-nhac-vien-hcm-89933', 350000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:89067', 300018, 'https://ticketbox.vn/hbso-89067-89067', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/hbso-89067-89067', 550000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:88427', 300019, 'https://ticketbox.vn/pepsi-presents-ravo-x-88427', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'festival', 'BAALS Music Festival 2014 - Crowd — Abffw, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:BAALS_Music_Festival_2014_-_Crowd.png', 'Ticketbox', 'https://ticketbox.vn/pepsi-presents-ravo-x-88427', 999000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:87500', 300020, 'https://ticketbox.vn/watera-87500', 'Ticketbox event page JSON-LD: title, dates, location coordinates, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail","venue.exactAddress"]', 'festival', 'BAALS Music Festival 2014 - Crowd — Abffw, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:BAALS_Music_Festival_2014_-_Crowd.png', 'Ticketbox', 'https://ticketbox.vn/watera-87500', 699000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:86725', 300021, 'https://ticketbox.vn/appassionata-classical-music-concert-86725-86725', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/appassionata-classical-music-concert-86725-86725', 500000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26775', 300022, 'https://ticketbox.vn/concert-the-colors-of-time-26775', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/concert-the-colors-of-time-26775', 850000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26769', 300023, 'https://ticketbox.vn/rare-masterpieces-26769', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/rare-masterpieces-26769', 650000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26418', 300024, 'https://ticketbox.vn/sao-concert-tram-sao-3-26418', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'festival', 'BAALS Music Festival 2014 - Crowd — Abffw, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:BAALS_Music_Festival_2014_-_Crowd.png', 'Ticketbox', 'https://ticketbox.vn/sao-concert-tram-sao-3-26418', 280000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26649', 300025, 'https://ticketbox.vn/anightofvirtuosoconcertos-26649', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/anightofvirtuosoconcertos-26649', 650000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26429', 300026, 'https://ticketbox.vn/2026-whib-fan-concert-in-ho-chi-minh-26429', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/2026-whib-fan-concert-in-ho-chi-minh-26429', 500000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26391', 300027, 'https://ticketbox.vn/say-hi-playhits-live-concert-26391', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/say-hi-playhits-live-concert-26391', 800000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:87379', 300028, 'https://ticketbox.vn/hbso-09-06-87379-87379', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/hbso-09-06-87379-87379', 80000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:87048', 300029, 'https://ticketbox.vn/hoa-nhac-ken-go-magic-in-the-wind-87048-87048', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer; contact phone appears in the page description.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/hoa-nhac-ken-go-magic-in-the-wind-87048-87048', 500000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:87737', 300030, 'https://ticketbox.vn/chuong-trinh-am-nhac-thinh-phong-tuyen-tap-am-nhac-phap-87737-87737', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/chuong-trinh-am-nhac-thinh-phong-tuyen-tap-am-nhac-phap-87737-87737', 100000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26729', 300031, 'https://ticketbox.vn/dem-nhac-ben-thanh-2511-26729', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/dem-nhac-ben-thanh-2511-26729', 300000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26405', 300032, 'https://ticketbox.vn/u-know-project-26-scene1-in-hcm-26405', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/u-know-project-26-scene1-in-hcm-26405', 2200000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26447', 300033, 'https://ticketbox.vn/the-starry-trinity-show-26447', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/the-starry-trinity-show-26447', 800000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26239', 300034, 'https://ticketbox.vn/mat-nham-mat-mo-concert-26239', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/mat-nham-mat-mo-concert-26239', 500000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26342', 300035, 'https://ticketbox.vn/mat-nham-mat-mo-concert-day-2-26342', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/mat-nham-mat-mo-concert-day-2-26342', 500000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:22897', 300036, 'https://ticketbox.vn/2024-chanyeol-live-tour-city-scape-22897', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/2024-chanyeol-live-tour-city-scape-22897', 2000000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:25100', 300037, 'https://ticketbox.vn/soobin-all-rounder-25100', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/soobin-all-rounder-25100', 800000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:23102', 300038, 'https://ticketbox.vn/ho-chi-minh-the-music-of-abba-arrival-23102', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/ho-chi-minh-the-music-of-abba-arrival-23102', 1250000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:22903', 300039, 'https://ticketbox.vn/live-concert-duc-tri-co-doi-lan-22903', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/live-concert-duc-tri-co-doi-lan-22903', 1000000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:25427', 300040, 'https://ticketbox.vn/live-concert-anh-sao-dem-25427', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/live-concert-anh-sao-dem-25427', 149000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:22908', 300041, 'https://ticketbox.vn/baotangcuanuoitiec-sg-vu-22908', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/baotangcuanuoitiec-sg-vu-22908', 599000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:22798', 300042, 'https://ticketbox.vn/20th-anniversary-2024-kim-jae-joong-22798', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/20th-anniversary-2024-kim-jae-joong-22798', 2000000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:22818', 300043, 'https://ticketbox.vn/saigon-international-guitar-festival-2024-22818', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'festival', 'BAALS Music Festival 2014 - Crowd — Abffw, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:BAALS_Music_Festival_2014_-_Crowd.png', 'Ticketbox', 'https://ticketbox.vn/saigon-international-guitar-festival-2024-22818', 240000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:89743', 300044, 'https://ticketbox.vn/hbso-89743-89743', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/hbso-89743-89743', 550000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:22824', 300045, 'https://ticketbox.vn/sg-chon-tim-show-vu-cat-tuong-tung-la-nguoi-binh-thuong-22824', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/sg-chon-tim-show-vu-cat-tuong-tung-la-nguoi-binh-thuong-22824', 550000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:23124', 300046, 'https://ticketbox.vn/mademoiselle-23124', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/mademoiselle-23124', 500000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:89500', 300047, 'https://ticketbox.vn/hbso-89500-89500', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/hbso-89500-89500', 700000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26448', 300048, 'https://ticketbox.vn/edge-of-calm-tour-tiffany-young-in-ho-chi-minh-26448', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/edge-of-calm-tour-tiffany-young-in-ho-chi-minh-26448', 1800000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26534', 300049, 'https://ticketbox.vn/tinh-ha-say-hi-concert-dem-2-26534', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/tinh-ha-say-hi-concert-dem-2-26534', 800000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26459', 300050, 'https://ticketbox.vn/giua-mot-van-tour-phung-khanh-linh-mo-rong-26459', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/giua-mot-van-tour-phung-khanh-linh-mo-rong-26459', 700000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26538', 300051, 'https://ticketbox.vn/trang-say-a-mid-autumn-piano-concert-26538', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/trang-say-a-mid-autumn-piano-concert-26538', 550000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26409', 300052, 'https://ticketbox.vn/the-starry-vocal-night-26409', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-08', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/the-starry-vocal-night-26409', 800000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26587', 300053, 'https://ticketbox.vn/a-night-of-tchaikovsky-26587', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-09', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/a-night-of-tchaikovsky-26587', 650000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:25787', 300054, 'https://ticketbox.vn/exo-planet-6-exhorizon-in-ho-chi-minh-city-25787', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-09', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/exo-planet-6-exhorizon-in-ho-chi-minh-city-25787', 3000000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:25665', 300055, 'https://ticketbox.vn/jessica-reflections-2026-25665', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-09', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/jessica-reflections-2026-25665', 1500000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.'),
    ('ticketbox:26452', 300056, 'https://ticketbox.vn/music-in-the-dark-2026-troi-cua-ta-dat-cua-ta-26452', 'Ticketbox event page JSON-LD: title, dates, venue, organizer and aggregate offer.', '2026-12-09', 'Not established', 'NEEDS_REVIEW', '["venue.capacity","organizer.contactEmail"]', 'concert', 'Live Concert GRAVITY — Fuerteloco, CC BY-SA 4.0, via Wikimedia Commons', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://commons.wikimedia.org/wiki/File:Live_Concert_GRAVITY.jpg', 'Ticketbox', 'https://ticketbox.vn/music-in-the-dark-2026-troi-cua-ta-dat-cua-ta-26452', 200000.00, 'VND', 'InStock', 'Historical external listing price; not this application''s ticket inventory.');


-- ----------------------------------------------------------------------------
-- Blog & Voting Tables (TicketFlow Feature Completion)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS blog_posts (
    post_id               BIGINT       NOT NULL AUTO_INCREMENT,
    slug                  VARCHAR(200) NOT NULL,
    title                 VARCHAR(255) NOT NULL,
    excerpt               TEXT         NULL,
    content               MEDIUMTEXT   NOT NULL,
    section_type          VARCHAR(50)  NOT NULL, -- HERO, GO_OUT, TIPS, NEWS
    tag                   VARCHAR(100) NULL,
    image_url             VARCHAR(1000) NULL,
    read_time_minutes     INT          DEFAULT 5,
    is_featured           BOOLEAN      NOT NULL DEFAULT FALSE,
    status                VARCHAR(30)  NOT NULL DEFAULT 'PUBLISHED',
    author_id             BIGINT       NULL,
    published_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (post_id),
    UNIQUE KEY uk_blog_slug (slug),
    CONSTRAINT fk_blog_author FOREIGN KEY (author_id) REFERENCES users (user_id) ON DELETE SET NULL,
    INDEX idx_blog_section (section_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blog_comments (
    comment_id            BIGINT       NOT NULL AUTO_INCREMENT,
    post_id               BIGINT       NOT NULL,
    user_id               BIGINT       NOT NULL,
    content               TEXT         NOT NULL,
    status                VARCHAR(30)  NOT NULL DEFAULT 'VISIBLE',
    created_at            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (comment_id),
    CONSTRAINT fk_comment_post FOREIGN KEY (post_id) REFERENCES blog_posts (post_id) ON DELETE CASCADE,
    CONSTRAINT fk_comment_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
    INDEX idx_comment_post (post_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS voting_campaigns (
    campaign_id           BIGINT       NOT NULL AUTO_INCREMENT,
    title                 VARCHAR(200) NOT NULL,
    description           TEXT         NULL,
    daily_quota_per_user  INT          NOT NULL DEFAULT 5,
    starts_at             DATETIME     NOT NULL,
    ends_at               DATETIME     NOT NULL,
    status                VARCHAR(30)  NOT NULL DEFAULT 'ACTIVE',
    created_at            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (campaign_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS voting_nominees (
    nominee_id            BIGINT       NOT NULL AUTO_INCREMENT,
    campaign_id           BIGINT       NOT NULL,
    event_id              BIGINT       NULL,
    name                  VARCHAR(150) NOT NULL,
    subtitle              VARCHAR(200) NULL,
    category              VARCHAR(50)  NOT NULL, -- ARTIST, CONCERT, STAGE
    image_url             VARCHAR(1000) NULL,
    vote_count            BIGINT       NOT NULL DEFAULT 0,
    created_at            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (nominee_id),
    CONSTRAINT fk_nominee_campaign FOREIGN KEY (campaign_id) REFERENCES voting_campaigns (campaign_id) ON DELETE CASCADE,
    CONSTRAINT fk_nominee_event FOREIGN KEY (event_id) REFERENCES events (event_id) ON DELETE SET NULL,
    INDEX idx_nominee_campaign (campaign_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_votes (
    vote_id               BIGINT       NOT NULL AUTO_INCREMENT,
    campaign_id           BIGINT       NOT NULL,
    nominee_id            BIGINT       NOT NULL,
    user_id               BIGINT       NOT NULL,
    vote_date             DATE         NOT NULL,
    created_at            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (vote_id),
    CONSTRAINT fk_vote_campaign FOREIGN KEY (campaign_id) REFERENCES voting_campaigns (campaign_id) ON DELETE CASCADE,
    CONSTRAINT fk_vote_nominee FOREIGN KEY (nominee_id) REFERENCES voting_nominees (nominee_id) ON DELETE CASCADE,
    CONSTRAINT fk_vote_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
    INDEX idx_user_vote_quota (campaign_id, user_id, vote_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Seed Data for Blog Posts & Voting Campaigns
-- ----------------------------------------------------------------------------

INSERT IGNORE INTO blog_posts (post_id, slug, title, excerpt, content, section_type, tag, image_url, read_time_minutes, is_featured, status) VALUES
(1, 'spacespeakers-kosmik-homecoming-hanoi', 'SpaceSpeakers Tổ Chức KOSMIK Live Concert Homecoming Tại Hà Nội', 'Sân khấu 360 độ hoành tráng cùng dàn line-up đỉnh cao.', 'Sau thành công vang dội tại TP. Hồ Chí Minh, SpaceSpeakers chính thức mang KOSMIK Live Concert Homecoming trở lại thủ đô Hà Nội với sân khấu 360 độ hoành tráng, dàn dựng âm thanh ánh sáng chuẩn quốc tế cùng toàn bộ thành viên Touliver, Binz, SOOBIN, Rhymastic, JustaTee.', 'HERO', 'Bản tin tối cổ', 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80', 4, 1, 'PUBLISHED'),
(2, 'anh-trai-say-hi-2026-bi-kip-san-ve', 'Anh Trai Say Hi Concert 2026: Bí Kíp Săn Vé & Lưu Ý Trước Giờ G', 'Mẹo săn vé flash sale và nhận ưu đãi độc quyền trên TicketFlow.', 'Để không bỏ lỡ vé trong đợt mở bán flash sale tại SVĐ Quốc gia Mỹ Đình, khán giả nên đăng nhập sẵn tài khoản TicketFlow, kiểm tra kết nối mạng ổn định và chuẩn bị sẵn phương thức thanh toán ví MoMo để hưởng ưu đãi TFMOMO100.', 'HERO', 'Tips giải ngố', 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1400&q=80', 5, 1, 'PUBLISHED'),
(3, 'golden-disc-awards-2026', 'GOLDEN DISC AWARDS 2026: 18 NGHỆ SĨ ĐÌNH ĐÁM CÙNG TẠO NÊN ĐÊM NHẠC LỊCH SỬ', 'Điểm danh dàn line-up bùng nổ và những màn kết hợp sân khấu được mong chờ nhất.', 'Lễ trao giải và đại nhạc hội quy tụ 18 nghệ sĩ hàng đầu châu Á với hệ thống sân khấu đa tầng và âm thanh vòm sống động.', 'GO_OUT', 'Đi đây trời?', 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80', 3, 0, 'PUBLISHED'),
(4, 'quang-le-hat-tai-tp-hcm', 'QUANG LÊ MANG HÀI KỊCH & CA NHẠC TỚI TP. HCM VÀO THÁNG 12', 'Sự kết hợp giữa âm nhạc trữ tình và sân khấu kịch nói đặc sắc dịp cuối năm.', 'Chương trình nghệ thuật đặc biệt diễn ra tại Nhà hát Hòa Bình với nhiều tiết mục được dàn dựng công phu.', 'GO_OUT', 'Đi đây trời?', 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=800&q=80', 4, 0, 'PUBLISHED'),
(5, 'nhung-thanh-pho-mo-mang-winter', 'CHỐN TIÊN MƠ MÀNG: GIÁ VÉ TỪ 650.000Đ ĐẾN 1.450.000Đ', 'Cập nhật sơ đồ khu vực, khung giờ check-in và các hoạt động bên lề tại Công viên Yên Sở.', 'Những Thành Phố Mơ Màng mùa đông mang đến không gian âm nhạc ngoài trời ấm áp cùng hơn 15 nghệ sĩ Indie được yêu thích.', 'GO_OUT', 'Đi đây trời?', 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=800&q=80', 3, 0, 'PUBLISHED'),
(6, 'mua-ve-truoc-tra-sau-vnpay-momo', 'Mua Vé Trước, Trả Sau: Cách Dùng VNPAY QR & Ví MoMo Trên TicketFlow', 'Hướng dẫn thanh toán siêu tốc trong 10 phút giữ chỗ để không mất vé khi flash sale.', 'Khi hệ thống khóa giữ vé trong 10 phút (TTL), việc chọn sẵn phương thức thanh toán nhanh giúp bạn hoàn tất đơn hàng chỉ trong vài giây.', 'TIPS', 'Tips giải ngố', 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80', 4, 1, 'PUBLISHED');

INSERT IGNORE INTO voting_campaigns (campaign_id, title, description, daily_quota_per_user, starts_at, ends_at, status) VALUES
(1, 'TicketFlow Annual Awards 2027', 'Bình chọn cho các nghệ sĩ, concert và sân khấu ấn tượng nhất năm. Mỗi tài khoản có hạn mức 5 lượt vote mỗi ngày.', 5, '2026-12-01 00:00:00', '2027-01-31 23:59:59', 'ACTIVE');

INSERT IGNORE INTO voting_nominees (nominee_id, campaign_id, event_id, name, subtitle, category, image_url, vote_count) VALUES
(1, 1, 300001, 'Anh Trai Say Hi Concert 2026 — Đêm Chung Kết', 'Vie Channel · DatVietVAC · SVĐ Mỹ Đình', 'CONCERT', 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=900&q=80', 48250),
(2, 1, NULL, 'HIEUTHUHAI', 'Nghệ sĩ trình diễn bùng nổ nhất 2026', 'ARTIST', 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=900&q=80', 43120),
(3, 1, 300004, 'Những Thành Phố Mơ Màng Winter 2026', 'Mơ Màng Production · Công viên Yên Sở', 'CONCERT', 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=900&q=80', 36840),
(4, 1, NULL, 'À Ố Show — Lune Production', 'Sân khấu nghệ thuật đương đại', 'STAGE', 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=900&q=80', 29410),
(5, 1, NULL, 'RHYDER', 'Nghệ sĩ sáng tạo & Live vocal ấn tượng', 'ARTIST', 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=900&q=80', 27950),
(6, 1, 300003, 'KOSMIK Live Concert — 360° Stage', 'SpaceSpeakers · Hệ thống âm thanh L-Acoustics', 'STAGE', 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=900&q=80', 25600);

-- ----------------------------------------------------------------------------
-- 3. V2 Enriched Real-World Events (4 Categories)
-- ----------------------------------------------------------------------------

-- 1. Organizers (100041+)
INSERT IGNORE INTO organizers (organizer_id, organization_name, contact_email, phone) VALUES
    (100041, 'SpaceSpeakers Label', 'booking@spacespeakers.vn', NULL),
    (100042, 'Lune Production — Hội An Lune Center', 'reservation@luneproduction.com', '02838239968'),
    (100043, 'Nhà hát Kịch IDECAF', 'contact@idecaf.vn', '02838239968'),
    (100044, 'Tuần Châu Hà Nội — Tinh Hoa Bắc Bộ', 'info@tinhhoabacbo.vn', NULL),
    (100045, 'Sunrise Events Vietnam', 'info@sunriseevents.com.vn', NULL),
    (100046, 'VnExpress Marathon & FPT Online', 'marathon@vnexpress.net', NULL),
    (100047, 'AI Summit Vietnam & Smart City Asia', 'hello@aisummitvn.com', NULL),
    (100048, 'TEDxHanoi & Vietnam Tech Summit', 'team@tedxhanoi.org', NULL);

-- 2. Venues (200045+)
INSERT IGNORE INTO venues (venue_id, venue_name, address, city, capacity, facilities) VALUES
    (200045, 'Trung tâm Triển lãm Quốc gia Việt Nam (VEC)', 'Đường Trường Sa, Đông Anh', 'Hà Nội', 30000, '360° Concert Hall, Exhibition District, Parking'),
    (200046, 'Hội An Lune Center', '1A Nguyễn Phúc Chu, Minh An', 'Đà Nẵng', 300, 'Bamboo Dome Theatre, Live Acoustic Instruments'),
    (200047, 'Nhà hát Kịch IDECAF', '28 Lê Thánh Tôn, Quận 1', 'TP. Hồ Chí Minh', 400, 'Drama Stage, Air Conditioning'),
    (200048, 'Nhà hát Bến Thành (IDECAF Stage)', '6 Mạc Đĩnh Chi, Quận 1', 'TP. Hồ Chí Minh', 1000, 'Grand Stage, Family Seating'),
    (200049, 'Sân khấu Thực cảnh Tuần Châu Hà Nội', 'Thôn Đa Phúc, Sài Sơn, Quốc Oai', 'Hà Nội', 2500, 'Outdoor Water Stage, Acoustic Lighting'),
    (200050, 'Đường đua Trung tâm Quận 1 — Thủ Thiêm', 'Đường Lê Duẩn, Quận 1', 'TP. Hồ Chí Minh', 15000, 'AIMS Certified Marathon Course, Hydration Stations'),
    (200051, 'Công viên Biển Đông', 'Đường Võ Nguyên Giáp, Sơn Trà', 'Đà Nẵng', 10000, 'Coastal Marathon Route, Chip Timing'),
    (200052, 'Quảng trường Đông Kinh Nghĩa Thục (Hồ Gươm)', 'Đinh Tiên Hoàng, Hoàn Kiếm', 'Hà Nội', 12000, 'Night Run Route, Race Expo'),
    (200053, 'Trung tâm Hội nghị Quốc gia (NCC)', 'Phạm Hùng, Nam Từ Liêm', 'Hà Nội', 3500, 'Main Auditorium, Startup Booths, Simultaneous Translation'),
    (200054, 'GEM Center', '8 Nguyễn Bỉnh Khiêm, Quận 1', 'TP. Hồ Chí Minh', 1500, 'Tech Conference Hall, Networking Lounge');

-- 3. Events (300057+) — using future dates in 2026-2027 so UPCOMING filters match
INSERT IGNORE INTO events (event_id, venue_id, organizer_id, title, description, category, start_date, end_date, status, image_url, featured, hot_rank) VALUES
    -- Nhạc sống (Âm nhạc)
    (300057, 200045, 100041, 'KOSMIK Live Concert: Homecoming (15 Years SpaceSpeakers)',
     'Đêm nhạc kỷ niệm 15 năm SpaceSpeakers với sân khấu 360 độ hoành tráng cùng Touliver, Binz, SOOBIN, Rhymastic, JustaTee.',
     'Âm nhạc', '2026-12-31 19:30:00', '2026-12-31 23:30:00', 'UPCOMING',
     'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80', TRUE, 1),
    (300058, 1, 100001, 'Anh Trai "Say Hi" — White Valentine Concert 2027',
     'Đại nhạc hội sân vận động quy tụ dàn Anh Trai với hệ thống âm thanh ánh sáng chuẩn quốc tế tại SVĐ Mỹ Đình.',
     'Âm nhạc', '2027-02-14 19:00:00', '2027-02-14 23:00:00', 'UPCOMING',
     'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80', TRUE, 2),

    -- Sân khấu & Nghệ thuật (Sân khấu)
    (300059, 200046, 100042, 'Teh Dar Show — Xiếc tre & Sử thi Tây Nguyên',
     'Vở diễn xiếc tre mạo hiểm kết hợp âm thanh cồng chiêng, tù và sống động bên sông Hoài do Lune Production dàn dựng.',
     'Sân khấu', '2027-01-16 18:00:00', '2027-01-16 19:15:00', 'UPCOMING',
     'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=1200&q=80', TRUE, 3),
    (300060, 200047, 100043, 'Kịch IDECAF: Đêm Giao Thừa Đáng Nhớ',
     'Vở kịch nói đặc sắc của Nhà hát Kịch IDECAF mang đậm chất châm biếm sâu cay và cảm xúc gia đình dịp đầu năm.',
     'Sân khấu', '2027-01-24 20:00:00', '2027-01-24 22:30:00', 'UPCOMING',
     'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=80', FALSE, NULL),
    (300061, 200048, 100043, 'Ngày Xửa Ngày Xưa — Phiên Bản Đặc Biệt 2027',
     'Chương trình kịch thiếu nhi và gia đình kinh điển của IDECAF với phục trang rực rỡ và dàn nghệ sĩ gạo cội.',
     'Sân khấu', '2027-02-07 19:30:00', '2027-02-07 22:00:00', 'UPCOMING',
     'https://images.unsplash.com/photo-1514306191717-452ec28c7814?auto=format&fit=crop&w=1200&q=80', FALSE, NULL),
    (300062, 200049, 100044, 'Vở Diễn Thực Cảnh Tinh Hoa Bắc Bộ',
     'Sân khấu mặt nước quy mô lớn tái hiện văn hóa dân gian Đồng bằng Bắc Bộ kết hợp công nghệ ánh sáng hiện đại.',
     'Sân khấu', '2027-01-30 19:30:00', '2027-01-30 21:00:00', 'UPCOMING',
     'https://images.unsplash.com/photo-1518834107812-67b0b7c58434?auto=format&fit=crop&w=1200&q=80', FALSE, NULL),

    -- Thể thao
    (300063, 200050, 100045, 'Giải Marathon Quốc tế TP.HCM Techcombank (Mùa 9)',
     'Giải chạy biểu tượng Đông Nam Á qua các cung đường lịch sử Quận 1 và cầu Thủ Thiêm với các cự ly 5km, 10km, 21km, 42km.',
     'Thể thao', '2027-01-17 04:00:00', '2027-01-17 11:00:00', 'UPCOMING',
     'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=1200&q=80', TRUE, 4),
    (300064, 200050, 100046, 'VnExpress Marathon Ho Chi Minh City Midnight 2027',
     'Giải chạy đêm quy mô 13.000 vận động viên khám phá Sài Gòn rực rỡ ánh đèn qua những tuyến phố trung tâm.',
     'Thể thao', '2027-03-07 00:30:00', '2027-03-07 06:30:00', 'UPCOMING',
     'https://images.unsplash.com/photo-1513593771513-7b58b6c4af38?auto=format&fit=crop&w=1200&q=80', FALSE, 5),
    (300065, 200051, 100046, 'VnExpress Marathon Da Nang International 2027',
     'Giải chạy quốc tế bên bờ biển Mỹ Khê Đà Nẵng đạt chuẩn AIMS/World Athletics quy tụ hàng nghìn runner.',
     'Thể thao', '2027-04-18 04:00:00', '2027-04-18 10:30:00', 'UPCOMING',
     'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80', FALSE, NULL),
    (300066, 200052, 100046, 'VnExpress Marathon Hanoi Midnight 2027',
     'Chinh phục cung đường chạy đêm qua Hồ Gươm, Lăng Bác và các di tích cổ kính của thủ đô Hà Nội.',
     'Thể thao', '2027-02-28 00:30:00', '2027-02-28 06:30:00', 'UPCOMING',
     'https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=1200&q=80', FALSE, NULL),

    -- Hội thảo
    (300067, 200045, 100047, 'AI Summit Vietnam 2027 — Smart City & Agentic AI',
     'Diễn đàn công nghệ AI trọng điểm với 12 phiên Signature Sessions về Humanoid, Agentic Finance, Trusted AI và AI Pitch Challenge.',
     'Hội thảo', '2027-01-22 08:30:00', '2027-01-22 17:30:00', 'UPCOMING',
     'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80', TRUE, 6),
    (300068, 200053, 100048, 'TEDxHanoi 2027: Ideas Shaping Tomorrow',
     'Sự kiện diễn thuyết độc lập theo bản quyền TED kết nối cộng đồng sáng tạo, công nghệ và tư duy đột phá tại Hà Nội.',
     'Hội thảo', '2027-02-20 13:30:00', '2027-02-20 18:00:00', 'UPCOMING',
     'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1200&q=80', FALSE, NULL),
    (300069, 200054, 100048, 'Vietnam Tech & Startup Summit 2027',
     'Hội thảo chuyên sâu về kiến trúc hệ thống chịu tải cao, gọi vốn Startup AI và Speed Mentoring cùng các CTO/Founder.',
     'Hội thảo', '2027-03-14 09:00:00', '2027-03-14 17:00:00', 'UPCOMING',
     'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80', FALSE, NULL),
    (300070, 200054, 100047, 'Workshop Thực hành GenAI & Kiến trúc Distributed Systems',
     'Workshop kỹ thuật chuyên sâu xây dựng ứng dụng AI Agent, Redis Lua Lock và Apache Kafka thực chiến cho kỹ sư phần mềm.',
     'Hội thảo', '2027-01-29 14:00:00', '2027-01-29 17:30:00', 'UPCOMING',
     'https://images.unsplash.com/photo-1591115765373-5207764f72e7?auto=format&fit=crop&w=1200&q=80', FALSE, NULL);

-- 4. Event Lineup (0-based lineup_order for Hibernate @OrderColumn)
INSERT IGNORE INTO event_lineup (event_id, lineup_order, artist_name) VALUES
    (300057, 0, 'Touliver'),
    (300057, 1, 'SOOBIN'),
    (300057, 2, 'Binz'),
    (300057, 3, 'Rhymastic'),
    (300058, 0, 'HIEUTHUHAI'),
    (300058, 1, 'RHYDER'),
    (300058, 2, 'Quang Hùng MasterD');

-- 5. Event Sessions
INSERT IGNORE INTO event_sessions (event_id, start_date, end_date, status) VALUES
    (300057, '2026-12-31 19:30:00', '2026-12-31 23:30:00', 'SCHEDULED'),
    (300058, '2027-02-14 19:00:00', '2027-02-14 23:00:00', 'SCHEDULED'),
    (300059, '2027-01-16 18:00:00', '2027-01-16 19:15:00', 'SCHEDULED'),
    (300060, '2027-01-24 20:00:00', '2027-01-24 22:30:00', 'SCHEDULED'),
    (300061, '2027-02-07 19:30:00', '2027-02-07 22:00:00', 'SCHEDULED'),
    (300062, '2027-01-30 19:30:00', '2027-01-30 21:00:00', 'SCHEDULED'),
    (300063, '2027-01-17 04:00:00', '2027-01-17 11:00:00', 'SCHEDULED'),
    (300064, '2027-03-07 00:30:00', '2027-03-07 06:30:00', 'SCHEDULED'),
    (300065, '2027-04-18 04:00:00', '2027-04-18 10:30:00', 'SCHEDULED'),
    (300066, '2027-02-28 00:30:00', '2027-02-28 06:30:00', 'SCHEDULED'),
    (300067, '2027-01-22 08:30:00', '2027-01-22 17:30:00', 'SCHEDULED'),
    (300068, '2027-02-20 13:30:00', '2027-02-20 18:00:00', 'SCHEDULED'),
    (300069, '2027-03-14 09:00:00', '2027-03-14 17:00:00', 'SCHEDULED'),
    (300070, '2027-01-29 14:00:00', '2027-01-29 17:30:00', 'SCHEDULED');

-- 6. Tickets Inventory (ticket_id 101+) so every new event can be booked & paid immediately
INSERT IGNORE INTO tickets (ticket_id, event_id, booking_id, ticket_type, ticket_subtitle, seat_code, inventory_mode, row_label, seat_number, price, availability_status, version) VALUES
    -- 300057: KOSMIK Live Concert
    (101, 300057, NULL, 'SVIP 360° Standing', 'Khu vực trung tâm sát sân khấu', 'KSM-S01', 'GA', NULL, NULL, 2800000.00, 'AVAILABLE', 0),
    (102, 300057, NULL, 'SVIP 360° Standing', 'Khu vực trung tâm sát sân khấu', 'KSM-S02', 'GA', NULL, NULL, 2800000.00, 'AVAILABLE', 0),
    (103, 300057, NULL, 'GA Zone A', 'Khu vực đứng phổ thông', 'KSM-G01', 'GA', NULL, NULL, 1200000.00, 'AVAILABLE', 0),
    (104, 300057, NULL, 'GA Zone A', 'Khu vực đứng phổ thông', 'KSM-G02', 'GA', NULL, NULL, 1200000.00, 'AVAILABLE', 0),

    -- 300058: Anh Trai Say Hi White Valentine
    (105, 300058, NULL, 'VIP Seated', 'Khán đài A trung tâm', 'WV-A01', 'RESERVED', 'A', 1, 2200000.00, 'AVAILABLE', 0),
    (106, 300058, NULL, 'VIP Seated', 'Khán đài A trung tâm', 'WV-A02', 'RESERVED', 'A', 2, 2200000.00, 'AVAILABLE', 0),
    (107, 300058, NULL, 'Standard Fanzone', 'Khu vực Fanzone', 'WV-F01', 'GA', NULL, NULL, 950000.00, 'AVAILABLE', 0),

    -- 300059: Teh Dar Show
    (108, 300059, NULL, 'Wow! Zone', 'Hàng ghế trung tâm tầm nhìn toàn cảnh', 'TD-W01', 'RESERVED', 'W', 1, 1600000.00, 'AVAILABLE', 0),
    (109, 300059, NULL, 'Wow! Zone', 'Hàng ghế trung tâm tầm nhìn toàn cảnh', 'TD-W02', 'RESERVED', 'W', 2, 1600000.00, 'AVAILABLE', 0),
    (110, 300059, NULL, 'Ooh! Zone', 'Ghế tiêu chuẩn', 'TD-O01', 'RESERVED', 'O', 1, 850000.00, 'AVAILABLE', 0),

    -- 300060: Kịch IDECAF Đêm Giao Thừa
    (111, 300060, NULL, 'Ghế VIP Tầng Trệt', 'Gần sân khấu, âm thanh rõ nét', 'ID-V01', 'RESERVED', 'A', 1, 450000.00, 'AVAILABLE', 0),
    (112, 300060, NULL, 'Ghế VIP Tầng Trệt', 'Gần sân khấu, âm thanh rõ nét', 'ID-V02', 'RESERVED', 'A', 2, 450000.00, 'AVAILABLE', 0),
    (113, 300060, NULL, 'Ghế Phổ Thông', 'Khu vực khán phòng chính', 'ID-S01', 'RESERVED', 'B', 1, 300000.00, 'AVAILABLE', 0),

    -- 300061: Ngày Xửa Ngày Xưa
    (114, 300061, NULL, 'Vé Gia Đình VIP', 'Hàng ghế đầu cho gia đình', 'NX-V01', 'RESERVED', 'A', 1, 500000.00, 'AVAILABLE', 0),
    (115, 300061, NULL, 'Vé Tiêu Chuẩn', 'Khu vực tầng trệt', 'NX-S01', 'RESERVED', 'C', 1, 320000.00, 'AVAILABLE', 0),

    -- 300062: Tinh Hoa Bắc Bộ
    (116, 300062, NULL, 'Hạng Bạch Kim', 'Khán đài mái che trung tâm', 'TH-P01', 'RESERVED', 'P', 1, 1200000.00, 'AVAILABLE', 0),
    (117, 300062, NULL, 'Hạng Vàng', 'Khán đài tiêu chuẩn', 'TH-G01', 'RESERVED', 'G', 1, 800000.00, 'AVAILABLE', 0),

    -- 300063: Techcombank HCMC Marathon
    (118, 300063, NULL, 'Bib 42km Full Marathon', 'Kèm Race-kit, áo Finisher & huy chương', 'TCB-42-01', 'GA', NULL, NULL, 1390000.00, 'AVAILABLE', 0),
    (119, 300063, NULL, 'Bib 21km Half Marathon', 'Kèm Race-kit & huy chương', 'TCB-21-01', 'GA', NULL, NULL, 990000.00, 'AVAILABLE', 0),
    (120, 300063, NULL, 'Bib 10km Run', 'Kèm Race-kit & áo chạy', 'TCB-10-01', 'GA', NULL, NULL, 690000.00, 'AVAILABLE', 0),

    -- 300064: VnExpress Marathon HCMC Midnight
    (121, 300064, NULL, 'Bib 21km Midnight', 'Cự ly Bán Marathon chạy đêm', 'VMH-21-01', 'GA', NULL, NULL, 1050000.00, 'AVAILABLE', 0),
    (122, 300064, NULL, 'Bib 10km Midnight', 'Cự ly 10km chạy đêm', 'VMH-10-01', 'GA', NULL, NULL, 750000.00, 'AVAILABLE', 0),

    -- 300065: VnExpress Marathon Da Nang
    (123, 300065, NULL, 'Bib 42km Coastal', 'Cự ly Full Marathon bờ biển', 'VMD-42-01', 'GA', NULL, NULL, 1290000.00, 'AVAILABLE', 0),
    (124, 300065, NULL, 'Bib 21km Coastal', 'Cự ly Half Marathon bờ biển', 'VMD-21-01', 'GA', NULL, NULL, 950000.00, 'AVAILABLE', 0),

    -- 300066: VnExpress Marathon Hanoi Midnight
    (125, 300066, NULL, 'Bib 21km Hanoi Night', 'Cự ly Bán Marathon Hồ Gươm', 'VMN-21-01', 'GA', NULL, NULL, 1090000.00, 'AVAILABLE', 0),
    (126, 300066, NULL, 'Bib 5km Fun Run', 'Cự ly 5km trải nghiệm phố cổ', 'VMN-05-01', 'GA', NULL, NULL, 550000.00, 'AVAILABLE', 0),

    -- 300067: AI Summit Vietnam
    (127, 300067, NULL, 'VIP Executive Pass', 'Full 12 Signature Sessions + VIP Lounge', 'AI-VIP-01', 'GA', NULL, NULL, 3500000.00, 'AVAILABLE', 0),
    (128, 300067, NULL, 'Standard Tech Pass', 'Tham dự hội thảo & AI District Expo', 'AI-STD-01', 'GA', NULL, NULL, 890000.00, 'AVAILABLE', 0),

    -- 300068: TEDxHanoi 2027
    (129, 300068, NULL, 'TEDx VIP Seat', 'Hàng ghế đầu + Teabreak giao lưu diễn giả', 'TDX-V01', 'RESERVED', 'A', 1, 1500000.00, 'AVAILABLE', 0),
    (130, 300068, NULL, 'TEDx Standard Pass', 'Ghế khán phòng chính', 'TDX-S01', 'RESERVED', 'B', 1, 750000.00, 'AVAILABLE', 0),

    -- 300069: Vietnam Tech & Startup Summit
    (131, 300069, NULL, 'Founder & Investor Pass', 'Kèm Speed Mentoring 1-1', 'VTS-F01', 'GA', NULL, NULL, 1800000.00, 'AVAILABLE', 0),
    (132, 300069, NULL, 'Developer Pass', 'Tham dự toàn bộ phiên kỹ thuật', 'VTS-D01', 'GA', NULL, NULL, 490000.00, 'AVAILABLE', 0),

    -- 300070: Workshop GenAI & Distributed Systems
    (133, 300070, NULL, 'Hands-on Workshop Pass', 'Kèm lab thực hành Redis/Kafka & tài liệu', 'WKS-01', 'GA', NULL, NULL, 390000.00, 'AVAILABLE', 0),
    (134, 300070, NULL, 'Early Bird Pass', 'Số lượng giới hạn cho lập trình viên', 'WKS-EB-01', 'GA', NULL, NULL, 250000.00, 'AVAILABLE', 0);
