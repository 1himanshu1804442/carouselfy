package com.example.carouselfy.service;

import com.example.carouselfy.dto.CarouselRequestDto;
import com.example.carouselfy.dto.CarouselResponseDto;
import com.example.carouselfy.dto.SlideDto;
import com.example.carouselfy.entity.Carousel;
import com.example.carouselfy.entity.Slide;
import com.example.carouselfy.entity.User;
import com.example.carouselfy.exception.BusinessException;
import com.example.carouselfy.exception.ResourceNotFoundException;
import com.example.carouselfy.repository.CarouselRepository;
import com.example.carouselfy.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Implementation of CarouselService for draft management.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class CarouselServiceImpl implements CarouselService {

    private final CarouselRepository carouselRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional
    public CarouselResponseDto createCarousel(CarouselRequestDto request) {
        log.info("Creating new carousel draft for user ID: {}", request.getUserId());
        
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + request.getUserId()));

        UUID carouselId = UUID.randomUUID();
        Carousel carousel = Carousel.builder()
                .id(carouselId)
                .user(user)
                .title(request.getTitle())
                .brandHandle(request.getBrandHandle())
                .build();

        try {
            if (request.getBrandConfig() != null) {
                carousel.setBrandConfig(objectMapper.writeValueAsString(request.getBrandConfig()));
            }
        } catch (Exception e) {
            log.warn("Failed to serialize brandConfig", e);
        }

        List<Slide> slides = new ArrayList<>();
        if (request.getSlides() != null) {
            for (SlideDto slideDto : request.getSlides()) {
                Slide slide = Slide.builder()
                        .id(UUID.randomUUID())
                        .carousel(carousel)
                        .slideOrder(slideDto.getSlideOrder())
                        .title(slideDto.getTitle())
                        .content(slideDto.getContent())
                        .slideType(slideDto.getSlideType())
                        .backgroundColor(slideDto.getBackgroundColor() != null ? slideDto.getBackgroundColor() : "#ffffff")
                        .textColor(slideDto.getTextColor() != null ? slideDto.getTextColor() : "#000000")
                        .build();
                slides.add(slide);
            }
        }
        carousel.setSlides(slides);

        Carousel saved = carouselRepository.save(carousel);
        log.info("Carousel saved with ID: {}", saved.getId());
        return mapToResponseDto(saved);
    }

    @Override
    @Transactional
    public CarouselResponseDto updateCarousel(UUID id, CarouselRequestDto request) {
        log.info("Updating carousel draft ID: {} for user: {}", id, request.getUserId());

        Carousel carousel = carouselRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Carousel not found with ID: " + id));

        // Verify that the requested user owns the carousel
        if (!carousel.getUser().getId().equals(request.getUserId())) {
            log.error("Ownership validation failed: User {} does not own carousel {}", request.getUserId(), id);
            throw new BusinessException("You are not authorized to export this carousel."); // Wait, in update: "Verify that requested userId owns the carousel (throw BusinessException if not)"
        }

        carousel.setTitle(request.getTitle());
        carousel.setBrandHandle(request.getBrandHandle());
        try {
            if (request.getBrandConfig() != null) {
                carousel.setBrandConfig(objectMapper.writeValueAsString(request.getBrandConfig()));
            }
        } catch (Exception e) {
            log.warn("Failed to serialize brandConfig", e);
        }

        // Remove existing slides and save new slide set
        carousel.getSlides().clear();
        if (request.getSlides() != null) {
            for (SlideDto slideDto : request.getSlides()) {
                Slide slide = Slide.builder()
                        .id(UUID.randomUUID())
                        .carousel(carousel)
                        .slideOrder(slideDto.getSlideOrder())
                        .title(slideDto.getTitle())
                        .content(slideDto.getContent())
                        .slideType(slideDto.getSlideType())
                        .backgroundColor(slideDto.getBackgroundColor() != null ? slideDto.getBackgroundColor() : "#ffffff")
                        .textColor(slideDto.getTextColor() != null ? slideDto.getTextColor() : "#000000")
                        .build();
                carousel.getSlides().add(slide);
            }
        }

        Carousel saved = carouselRepository.save(carousel);
        log.info("Carousel draft ID: {} updated successfully", id);
        return mapToResponseDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public CarouselResponseDto getCarouselById(UUID id) {
        log.info("Fetching carousel draft ID: {}", id);
        Carousel carousel = carouselRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Carousel not found with ID: " + id));
        return mapToResponseDto(carousel);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CarouselResponseDto> getCarouselsByUserId(UUID userId) {
        log.info("Fetching all carousel drafts for user ID: {}", userId);
        return carouselRepository.findByUserId(userId).stream()
                .map(this::mapToResponseDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void deleteCarousel(UUID id) {
        log.info("Deleting carousel draft ID: {}", id);
        Carousel carousel = carouselRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Carousel not found with ID: " + id));
        carouselRepository.delete(carousel);
        log.info("Carousel draft ID: {} deleted successfully", id);
    }

    private CarouselResponseDto mapToResponseDto(Carousel carousel) {
        Object brandConfigObj = null;
        try {
            if (carousel.getBrandConfig() != null) {
                brandConfigObj = objectMapper.readValue(carousel.getBrandConfig(), Object.class);
            }
        } catch (Exception e) {
            log.warn("Failed to parse brandConfig", e);
        }

        return CarouselResponseDto.builder()
                .id(carousel.getId())
                .userId(carousel.getUser().getId())
                .title(carousel.getTitle())
                .brandHandle(carousel.getBrandHandle())
                .brandConfig(brandConfigObj)
                .slides(carousel.getSlides().stream()
                        .map(slide -> SlideDto.builder()
                                .id(slide.getId())
                                .slideOrder(slide.getSlideOrder())
                                .title(slide.getTitle())
                                .content(slide.getContent())
                                .slideType(slide.getSlideType())
                                .backgroundColor(slide.getBackgroundColor())
                                .textColor(slide.getTextColor())
                                .build())
                        .collect(Collectors.toList()))
                .build();
    }
}
