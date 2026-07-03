package com.example.carouselfy.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.UUID;

/**
 * Data Transfer Object for Slide entities.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SlideDto {
    private UUID id;
    private Integer slideOrder;
    private String title;
    private String content;
    private String slideType;
    private String backgroundColor;
    private String textColor;
}
