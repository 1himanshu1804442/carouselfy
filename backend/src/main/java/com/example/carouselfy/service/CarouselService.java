package com.example.carouselfy.service;

import com.example.carouselfy.dto.CarouselRequestDto;
import com.example.carouselfy.dto.CarouselResponseDto;
import java.util.List;
import java.util.UUID;

/**
 * Service interface for Carousel draft management.
 */
public interface CarouselService {
    CarouselResponseDto createCarousel(CarouselRequestDto request);
    CarouselResponseDto updateCarousel(UUID id, CarouselRequestDto request);
    CarouselResponseDto getCarouselById(UUID id);
    List<CarouselResponseDto> getCarouselsByUserId(UUID userId);
    void deleteCarousel(UUID id);
}
