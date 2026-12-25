package com.concert.ticketing.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "event_external_data")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventExternalData {

    @Id
    @Column(name = "external_id", length = 100)
    private String externalId;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id", nullable = false, unique = true)
    private Event event;

    @Column(name = "source_url", length = 1000)
    private String sourceUrl;

    @Column(name = "source_evidence", columnDefinition = "TEXT")
    private String sourceEvidence;

    @Column(name = "checked_at")
    private LocalDate checkedAt;

    @Column(name = "reuse_permission", length = 100)
    private String reusePermission;

    @Column(name = "import_status", length = 30)
    private String importStatus;

    @Column(name = "missing_required_fields", columnDefinition = "JSON")
    private String missingRequiredFields;

    @Column(name = "image_asset_ref", length = 100)
    private String imageAssetRef;

    @Column(name = "image_attribution_text", length = 500)
    private String imageAttributionText;

    @Column(name = "image_license", length = 100)
    private String imageLicense;

    @Column(name = "image_license_url", length = 1000)
    private String imageLicenseUrl;

    @Column(name = "image_source_page", length = 1000)
    private String imageSourcePage;

    @Column(name = "external_offer_source", length = 100)
    private String externalOfferSource;

    @Column(name = "external_offer_url", length = 1000)
    private String externalOfferUrl;

    @Column(name = "external_starting_price", precision = 12, scale = 2)
    private BigDecimal externalStartingPrice;

    @Column(name = "external_currency", length = 10)
    private String externalCurrency;

    @Column(name = "external_availability", length = 30)
    private String externalAvailability;

    @Column(name = "external_offer_note", columnDefinition = "TEXT")
    private String externalOfferNote;
}
