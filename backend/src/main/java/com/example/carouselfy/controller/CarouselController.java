package com.example.carouselfy.controller;

import com.example.carouselfy.dto.CarouselRequestDto;
import com.example.carouselfy.dto.CarouselResponseDto;
import com.example.carouselfy.service.CarouselService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * REST Controller for Carousel Draft Management.
 */
@RestController
@RequestMapping("/api/carousels")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
@Slf4j
public class CarouselController {

    private final CarouselService carouselService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CarouselResponseDto createCarousel(@Valid @RequestBody CarouselRequestDto request) {
        log.info("Received POST request to create carousel draft: {}", request.getTitle());
        return carouselService.createCarousel(request);
    }

    @PutMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    public CarouselResponseDto updateCarousel(@PathVariable UUID id, @Valid @RequestBody CarouselRequestDto request) {
        log.info("Received PUT request to update carousel draft ID: {}", id);
        return carouselService.updateCarousel(id, request);
    }

    @GetMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    public CarouselResponseDto getCarouselById(@PathVariable UUID id) {
        log.info("Received GET request for carousel draft ID: {}", id);
        return carouselService.getCarouselById(id);
    }

    @GetMapping("/user/{userId}")
    @ResponseStatus(HttpStatus.OK)
    public List<CarouselResponseDto> getCarouselsByUserId(@PathVariable UUID userId) {
        log.info("Received GET request for carousels list of user ID: {}", userId);
        return carouselService.getCarouselsByUserId(userId);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCarousel(@PathVariable UUID id) {
        log.info("Received DELETE request for carousel draft ID: {}", id);
        carouselService.deleteCarousel(id);
    }
}
