package com.concert.ticketing.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "tickets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ticket {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ticket_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id")
    private Booking booking;

    @Column(name = "ticket_type", nullable = false, length = 100)
    private String ticketType;

    @Column(name = "ticket_subtitle", length = 200)
    private String ticketSubtitle;

    @Column(name = "seat_code", length = 30)
    private String seatCode;

    @Column(name = "inventory_mode", length = 20)
    @Builder.Default
    private String inventoryMode = "RESERVED";

    @Column(name = "row_label", length = 10)
    private String rowLabel;

    @Column(name = "seat_number")
    private Integer seatNumber;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(name = "availability_status", nullable = false, length = 30)
    private String availabilityStatus;

    @Version
    private Long version;
}
