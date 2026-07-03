package com.example.carouselfy.entity;

import jakarta.persistence.*;
import lombok.*;
import java.util.UUID;

/**
 * Entity representing a single Slide within a Carousel.
 */
@Entity
@Table(name = "slides")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Slide {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "carousel_id", nullable = false)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Carousel carousel;

    @Column(name = "slide_order", nullable = false)
    private Integer slideOrder;

    private String title;

    private String content;

    @Column(name = "slide_type", nullable = false)
    private String slideType; // INTRO, CONTENT, OUTRO

    @Column(name = "background_color")
    private String backgroundColor;

    @Column(name = "text_color")
    private String textColor;
}
