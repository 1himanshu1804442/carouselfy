package com.example.carouselfy.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;
import java.util.UUID;

/**
 * Data Transfer Object representing the response details of a Carousel.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CarouselResponseDto {
    private UUID id;
    private UUID userId;
    private String title;
    private String brandHandle;

    private Object brandConfig;
    private List<SlideDto> slides;
}
