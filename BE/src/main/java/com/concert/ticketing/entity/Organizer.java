package com.concert.ticketing.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "organizers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Organizer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "organizer_id")
    private Long id;

    @Column(name = "organization_name", nullable = false, length = 150)
    private String organizationName;

    @Column(name = "contact_email", length = 150)
    private String contactEmail;

    @Column(length = 20)
    private String phone;
}
