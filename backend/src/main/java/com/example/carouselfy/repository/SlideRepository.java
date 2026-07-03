package com.example.carouselfy.repository;

import com.example.carouselfy.entity.Slide;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

/**
 * Repository interface for Slide entities.
 */
@Repository
public interface SlideRepository extends JpaRepository<Slide, UUID> {
}
