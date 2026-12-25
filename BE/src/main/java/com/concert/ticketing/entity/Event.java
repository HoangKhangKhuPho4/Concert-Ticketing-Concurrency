package com.concert.ticketing.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "events")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "event_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "venue_id", nullable = false)
    private Venue venue;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "organizer_id", nullable = false)
    private Organizer organizer;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, length = 80)
    private String category;

    @Column(name = "start_date", nullable = false)
    private LocalDateTime startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDateTime endDate;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(name = "image_url", length = 1000)
    private String imageUrl;

    @Column(nullable = false)
    @Builder.Default
    private boolean featured = false;

    @Column(name = "hot_rank")
    private Integer hotRank;

    @ElementCollection
    @CollectionTable(name = "event_lineup", joinColumns = @JoinColumn(name = "event_id"))
    @Column(name = "artist_name", nullable = false, length = 150)
    @OrderColumn(name = "lineup_order")
    @Builder.Default
    private List<String> lineup = new ArrayList<>();
}
