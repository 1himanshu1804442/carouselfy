package com.example.carouselfy.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;
import java.util.UUID;

/**
 * Data Transfer Object for creating or updating a Carousel.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CarouselRequestDto {

    @NotNull(message = "User ID is required")
    private UUID userId;

    @NotBlank(message = "Title cannot be blank")
    private String title;

    private String brandHandle;

    private Object brandConfig;

    private List<SlideDto> slides;
}
