-- ============================================================================
-- V2: Enrich Real-World Events across Nhạc sống (Âm nhạc), Sân khấu,
--     Thể thao, and Hội thảo (Idempotent, UTF-8, +07:00)
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+07:00';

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
