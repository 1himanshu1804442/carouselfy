package com.example.carouselfy.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Entity representing an audit log of a PDF export.
 */
@Entity
@Table(name = "export_logs")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExportLog {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "carousel_id")
    private Carousel carousel;

    @Column(name = "exported_at", nullable = false)
    @Builder.Default
    private OffsetDateTime exportedAt = OffsetDateTime.now();
}
