package com.example.carouselfy.repository;

import com.example.carouselfy.entity.Carousel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;

/**
 * Repository interface for Carousel entities.
 */
@Repository
public interface CarouselRepository extends JpaRepository<Carousel, UUID> {
    List<Carousel> findByUserId(UUID userId);
}
