package com.concert.ticketing.config;

import com.concert.ticketing.entity.Event;
import com.concert.ticketing.entity.EventSession;
import com.concert.ticketing.entity.Organizer;
import com.concert.ticketing.entity.Ticket;
import com.concert.ticketing.entity.Venue;
import com.concert.ticketing.repository.BookingRepository;
import com.concert.ticketing.repository.EventRepository;
import com.concert.ticketing.repository.EventSessionRepository;
import com.concert.ticketing.repository.OrganizerRepository;
import com.concert.ticketing.repository.TicketRepository;
import com.concert.ticketing.repository.VenueRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Component
@Profile("local")
@RequiredArgsConstructor
public class LocalDiscoveryDataInitializer implements ApplicationRunner {

    private final EventRepository eventRepository;
    private final EventSessionRepository eventSessionRepository;
    private final BookingRepository bookingRepository;
    private final OrganizerRepository organizerRepository;
    private final TicketRepository ticketRepository;
    private final VenueRepository venueRepository;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        for (DemoEvent seed : demoEvents()) {
            Organizer organizer = organizerRepository.findByOrganizationName(seed.organizerName())
                    .orElseGet(() -> organizerRepository.save(Organizer.builder()
                            .organizationName(seed.organizerName())
                            .contactEmail(seed.organizerEmail())
                            .phone(seed.organizerPhone())
                            .build()));
            Venue venue = venueRepository.findByVenueName(seed.venueName())
                    .orElseGet(() -> venueRepository.save(Venue.builder()
                            .venueName(seed.venueName())
                            .address(seed.venueAddress())
                            .city(seed.city())
                            .capacity(seed.venueCapacity())
                            .facilities(seed.venueFacilities())
                            .build()));
            Event event = eventRepository.findByTitle(seed.title())
                    .orElseGet(() -> Event.builder().title(seed.title()).build());

            event.setOrganizer(organizer);
            event.setVenue(venue);
            event.setTitle(seed.title());
            event.setDescription(seed.description());
            event.setCategory(seed.category());
            event.setStartDate(seed.startDate());
            event.setEndDate(seed.endDate());
            event.setStatus("UPCOMING");
            event.setImageUrl(seed.imageUrl());
            event.setFeatured(seed.featured());
            event.setHotRank(seed.hotRank());
            event.setLineup(new ArrayList<>(seed.lineup()));
            event = eventRepository.save(event);

            seedSession(event);
            seedTicketInventory(event, seed.tiers(), bookingRepository.countByEventId(event.getId()) > 0);
        }
    }

    private void seedSession(Event event) {
        if (!eventSessionRepository.findByEventIdOrderByStartDateAsc(event.getId()).isEmpty()) {
            return;
        }
        eventSessionRepository.save(EventSession.builder()
                .event(event)
                .startDate(event.getStartDate())
                .endDate(event.getEndDate())
                .status("SCHEDULED")
                .build());
    }

    private void seedTicketInventory(Event event, List<DemoTier> tiers, boolean eventHasBookings) {
        if (eventHasBookings) {
            return;
        }
        List<Ticket> ticketsToSave = new ArrayList<>();
        for (DemoTier tier : tiers) {
            long available = ticketRepository.countByEventIdAndTicketTypeAndAvailabilityStatus(
                    event.getId(), tier.name(), "AVAILABLE");
            long missing = Math.max(0, tier.available() - available);
            for (long i = 0; i < missing; i++) {
                ticketsToSave.add(ticket(event, tier, "AVAILABLE"));
            }
            if (tier.available() == 0
                    && ticketRepository.countByEventIdAndTicketType(event.getId(), tier.name()) == 0) {
                ticketsToSave.add(ticket(event, tier, "SOLD_OUT"));
            }
        }
        ticketRepository.saveAll(ticketsToSave);
    }

    private Ticket ticket(Event event, DemoTier tier, String status) {
        return Ticket.builder()
                .event(event)
                .ticketType(tier.name())
                .ticketSubtitle(tier.subtitle())
                .price(BigDecimal.valueOf(tier.price()))
                .availabilityStatus(status)
                .build();
    }

    private List<DemoEvent> demoEvents() {
        return List.of(
                new DemoEvent(
                        "Anh Trai Say Hi Concert 2026 — Đêm Chung Kết", "Âm nhạc",
                        "Đêm nhạc quy tụ 30 nghệ sĩ với sân khấu 360 độ quy mô hơn 35.000 khán giả, "
                                + "dàn dựng âm thanh L-Acoustics và pháo hoa nghệ thuật.",
                        date(2026, 12, 14, 19, 30), date(2026, 12, 14, 23, 0),
                        "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80",
                        true, 1, "SVĐ Quốc gia Mỹ Đình", "Lê Đức Thọ, Nam Từ Liêm",
                        "Hà Nội", 40000, "360 Stage, parking", "Vie Channel · DatVietVAC",
                        "contact@datvietvac.vn", "19006408",
                        List.of("HIEUTHUHAI", "RHYDER", "Quang Hùng MasterD", "Isaac", "+26 Nghệ sĩ"),
                        List.of(
                                new DemoTier("SVIP STANDING A", "Sát sân khấu", 2500000, 42),
                                new DemoTier("VIP SEATED B", "Khán đài trung tâm", 1850000, 8),
                                new DemoTier("CAT 1 — Khán đài C", "Ghế ngồi mái che", 1200000, 65),
                                new DemoTier("CAT 2 — Phổ thông", "Khán đài trên cao", 850000, 0))),
                new DemoEvent(
                        "Những Thành Phố Mơ Màng", "Âm nhạc",
                        "Lễ hội âm nhạc Indie ngoài trời với không gian giữa thiên nhiên và dàn nghệ sĩ trẻ.",
                        date(2026, 12, 21, 16, 0), date(2026, 12, 21, 22, 30),
                        "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=900&q=80",
                        false, 2, "Công viên Yên Sở", "Hoàng Mai",
                        "Hà Nội", 10000, "Outdoor venue", "Mơ Màng Production",
                        "contact@mommang.example", null,
                        List.of("Cá Hồi Hoang", "Ngọt", "Vũ.", "Chillies", "+12 Nghệ sĩ"),
                        List.of(
                                new DemoTier("Early Bird", "Khu vực tự do", 650000, 120),
                                new DemoTier("Standard Zone", "Gần sân khấu chính", 850000, 85),
                                new DemoTier("VIP Lounge", "Lối đi riêng & đồ uống", 1450000, 12))),
                new DemoEvent(
                        "À Ố Show — Lune Production", "Sân khấu",
                        "Vở xiếc tre đương đại kết hợp âm nhạc dân tộc sống động, tái hiện nét đẹp văn hóa Nam Bộ.",
                        date(2026, 12, 18, 18, 0), date(2026, 12, 18, 19, 30),
                        "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=900&q=80",
                        false, 3, "Nhà hát TP. Hồ Chí Minh", "7 Công Trường Lam Sơn, Quận 1",
                        "TP. Hồ Chí Minh", 500, "Acoustic hall", "Lune Production",
                        "info@luneproduction.com", "02838239968",
                        List.of("Đạo diễn Tuấn Lê", "Nhạc sĩ Nhất Lý", "Đoàn Xiếc Lune"),
                        List.of(
                                new DemoTier("Aah! Zone", "Tầng trệt & ban công", 800000, 50),
                                new DemoTier("Ooh! Zone", "Tầm nhìn trung tâm", 1250000, 30),
                                new DemoTier("Wow! VIP", "Hàng ghế đẹp nhất", 1750000, 12))),
                new DemoEvent(
                        "VnExpress Marathon Ho Chi Minh", "Thể thao",
                        "Giải chạy đêm và bình minh qua các cung đường biểu tượng của TP. Hồ Chí Minh.",
                        date(2026, 12, 22, 4, 0), date(2026, 12, 22, 10, 30),
                        "https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?auto=format&fit=crop&w=900&q=80",
                        false, 4, "Khu đô thị Thủ Thiêm", "TP. Thủ Đức",
                        "TP. Hồ Chí Minh", 20000, "Race village", "VnExpress Marathon",
                        "contact@vnexpressmarathon.example", null,
                        List.of("10KM", "21KM Half Marathon", "42KM Full Marathon"),
                        List.of(
                                new DemoTier("Cự ly 10KM", "Bao gồm Racekit & Áo đấu", 590000, 15),
                                new DemoTier("Half Marathon 21KM", "Bao gồm Racekit & Finisher Shirt", 890000, 9),
                                new DemoTier("Full Marathon 42KM", "Đầy đủ vật phẩm & Huy chương", 1190000, 5))),
                new DemoEvent(
                        "Vietnam Java & High-Concurrency Summit", "Hội thảo",
                        "Hội thảo về Java 21 Virtual Threads, Spring Boot, xử lý đồng thời cao và Redis/MySQL.",
                        date(2026, 12, 28, 8, 30), date(2026, 12, 28, 17, 0),
                        "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80",
                        false, 5, "GEM Center", "8 Nguyễn Bỉnh Khiêm, Quận 1",
                        "TP. Hồ Chí Minh", 1500, "Conference rooms", "Vietnam Java Community",
                        "hello@vietnamjava.example", null,
                        List.of("Java Champion", "Spring Boot Architects", "Principal Engineers"),
                        List.of(
                                new DemoTier("Standard Pass", "Tham dự toàn bộ phiên chia sẻ", 350000, 90),
                                new DemoTier("Workshop + Networking", "Kèm lab thực hành & tiệc trà", 750000, 25)))
        );
    }

    private LocalDateTime date(int year, int month, int day, int hour, int minute) {
        return LocalDateTime.of(year, month, day, hour, minute);
    }

    private record DemoEvent(
            String title,
            String category,
            String description,
            LocalDateTime startDate,
            LocalDateTime endDate,
            String imageUrl,
            boolean featured,
            int hotRank,
            String venueName,
            String venueAddress,
            String city,
            int venueCapacity,
            String venueFacilities,
            String organizerName,
            String organizerEmail,
            String organizerPhone,
            List<String> lineup,
            List<DemoTier> tiers
    ) {
    }

    private record DemoTier(String name, String subtitle, long price, int available) {
    }
}
