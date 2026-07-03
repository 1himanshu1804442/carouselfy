package com.example.carouselfy.entity;

import jakarta.persistence.*;
import lombok.*;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Entity representing a Carousel draft.
 */
@Entity
@Table(name = "carousels")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Carousel {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String title;

    @Column(name = "brand_handle")
    private String brandHandle;

    @Column(name = "brand_config", columnDefinition = "TEXT")
    private String brandConfig;

    @OneToMany(mappedBy = "carousel", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("slideOrder ASC")
    @Builder.Default
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private List<Slide> slides = new ArrayList<>();
}
