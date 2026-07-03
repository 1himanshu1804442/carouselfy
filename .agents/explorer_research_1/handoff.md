# Handoff Report: Micro-SaaS POC Research & Architectural Design

## 1. Observation

- **Project Workspace Structure**: Listing the files in `C:\Users\hy180\Desktop\money_maker_poc` reveals a minimal baseline containing only the `.agents/` metadata directory and a standard `PROJECT.md` file indicating that Milestones 1–5 are currently pending research and idea selection.
- **Original User Request**: The file `C:\Users\hy180\Desktop\money_maker_poc\.agents\ORIGINAL_REQUEST.md` mandates the selection of a trending micro-SaaS or utility app, building a functional POC focusing entirely on the core feature value proposition, with ausable web interface, while omitting complex payment integration or authentication.
- **Technology Constraints**: The project must use Java Spring Boot (Backend) with a PostgreSQL database, and React (Frontend).
- **Core Global Coding Guidelines (from user_global)**:
  - **No Placeholders**: Never write comments like `// TODO: implement logic here` or `...rest of code`. Always provide fully functional code.
  - **Explain the 'Why'**: Document logic blocks clearly for learning purposes.
  - **Backend (Spring Boot)**: Strict layered architecture (Controller, Service, Repository), verbose logging using standard SLF4J, constructor-based dependency injection, and explicit exception handling using `@ControllerAdvice`.
  - **Frontend (React)**: Clear directory structure, functional components and hooks only, and strict API separation (no direct fetch/axios inside UI components).

---

## 2. Logic Chain

1. **Selecting the Ideal Micro-SaaS/Utility App**:
   - **Candidate 1: Dynamic OG Image Generator**. Generates open-graph social share cards. Very useful, but relies heavily on visual layout rendering (which can be tricky to design dynamically on the frontend canvas).
   - **Candidate 2: Automated Newsletter Link Curator & Summarizer**. Feasible, but external APIs (e.g., LLMs or RSS feed parser stability) increase failure rates in POC testing.
   - **Candidate 3 (Recommended): "Carouselfy" — LinkedIn/Instagram PDF Carousel Generator**. Content creators, LinkedIn influencers, and brands spend hours formatting slides. Visually rich swipeable PDF carousels perform exceptionally well on LinkedIn. 
   
2. **Why Carouselfy is the Best Option**:
   - **Monetization Hook**: The core feature can limit free tier users to 5 PDF exports per month. The backend can enforce this easily, creating a natural upgrade vector to "Pro" (unlimited exports).
   - **Backend Feasibility**: Generating high-fidelity PDFs with custom slide-by-slide aspect ratios (e.g., 1080x1350 for portrait slides) using Java's open-source `OpenPDF` library is extremely clean and stable.
   - **Frontend Engagement**: A React canvas dashboard allows users to modify headers, body content, individual slide background colors, text colors, and brand handles dynamically with real-time previewing.
   - **Tech Stack Alignment**: Maps cleanly onto JPA Entities (Users, Carousels, Slides, ExportLogs), Spring Repositories, Services, and REST endpoints, with React UI routing.

3. **Architectural Mapping**:
   - A React editor page manages the visual slide deck using a custom React state hook (`useCarouselEditor.js`).
   - All network interactions are decoupled into `src/services/carouselService.js` and `api.js` to ensure decoupling.
   - The Spring Boot backend processes requests via controllers, runs them through services, validates tier usage boundaries (throwing explicit `BusinessException`), generates PDF binary streams, and writes logs to PostgreSQL.

---

## 3. Caveats

- **No Auth Mocking**: Since complex authentication is excluded by R3, a seeded mock user ID (`c1a85b9b-8d6e-44d7-a50d-d41982b6e147`) is hardcoded in the React client and the backend schema. This mock user is configured with the `FREE` tier to demonstrate the monthly export limitation check in the code.
- **Font Rendering Constraints**: To avoid complex custom TTF font registration inside Docker or standard OS environments, the PDF generator relies on built-in standard PDF fonts (`Helvetica`, `Times`, `Courier`).
- **Local File System Mocking for Branding Logos**: In the POC, the brand logo feature takes an external image URL string instead of multi-part file uploads to keep the POC lightweight and robust.

---

## 4. Conclusion

We recommend building **"Carouselfy"**, a LinkedIn/Instagram PDF Carousel Generator. Below is the complete architectural layout, database scripts, Java classes, and React components designed to satisfy the core global directives.

### 4.1 Database PostgreSQL Schema (DDL)

```sql
-- PostgreSQL DDL Script for Carouselfy POC
-- Targets PostgreSQL dialect

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    tier VARCHAR(50) NOT NULL DEFAULT 'FREE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS carousels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    brand_handle VARCHAR(100),
    brand_logo_url VARCHAR(512),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS slides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    carousel_id UUID NOT NULL REFERENCES carousels(id) ON DELETE CASCADE,
    slide_order INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT,
    slide_type VARCHAR(50) NOT NULL DEFAULT 'CONTENT',
    background_color VARCHAR(100),
    text_color VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS export_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    carousel_id UUID NOT NULL REFERENCES carousels(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    format VARCHAR(50) NOT NULL,
    exported_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Seed Initial User for testing
INSERT INTO users (id, username, email, tier) 
VALUES ('c1a85b9b-8d6e-44d7-a50d-d41982b6e147', 'creator_jane', 'jane@carouselfy.com', 'FREE')
ON CONFLICT (id) DO NOTHING;
```

---

### 4.2 Java Spring Boot Backend Architecture

#### 4.2.1 Domain Entities

```java
// File: src/main/java/com/example/carouselfy/entity/UserTier.java
package com.example.carouselfy.entity;

public enum UserTier {
    FREE,
    PRO
}
```

```java
// File: src/main/java/com/example/carouselfy/entity/SlideType.java
package com.example.carouselfy.entity;

public enum SlideType {
    INTRO,
    CONTENT,
    OUTRO
}
```

```java
// File: src/main/java/com/example/carouselfy/entity/User.java
package com.example.carouselfy.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "users")
@Getter
@Setter
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(nullable = false, unique = true)
    private String username;

    @Column(nullable = false, unique = true)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserTier tier = UserTier.FREE;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
```

```java
// File: src/main/java/com/example/carouselfy/entity/Carousel.java
package com.example.carouselfy.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "carousels")
@Getter
@Setter
public class Carousel {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String title;

    @Column(name = "brand_handle")
    private String brandHandle;

    @Column(name = "brand_logo_url")
    private String brandLogoUrl;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
```

```java
// File: src/main/java/com/example/carouselfy/entity/Slide.java
package com.example.carouselfy.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "slides")
@Getter
@Setter
public class Slide {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "carousel_id", nullable = false)
    private Carousel carousel;

    @Column(name = "slide_order", nullable = false)
    private Integer slideOrder;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String content;

    @Enumerated(EnumType.STRING)
    @Column(name = "slide_type", nullable = false)
    private SlideType slideType = SlideType.CONTENT;

    @Column(name = "background_color")
    private String backgroundColor;

    @Column(name = "text_color")
    private String textColor;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
```

```java
// File: src/main/java/com/example/carouselfy/entity/ExportLog.java
package com.example.carouselfy.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "export_logs")
@Getter
@Setter
public class ExportLog {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "carousel_id", nullable = false)
    private Carousel carousel;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String format;

    @CreationTimestamp
    @Column(name = "exported_at", nullable = false, updatable = false)
    private LocalDateTime exportedAt;
}
```

#### 4.2.2 Spring Data Repositories

```java
// File: src/main/java/com/example/carouselfy/repository/UserRepository.java
package com.example.carouselfy.repository;

import com.example.carouselfy.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
}
```

```java
// File: src/main/java/com/example/carouselfy/repository/CarouselRepository.java
package com.example.carouselfy.repository;

import com.example.carouselfy.entity.Carousel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;

@Repository
public interface CarouselRepository extends JpaRepository<Carousel, UUID> {
    List<Carousel> findByUserIdOrderByUpdatedAtDesc(UUID userId);
}
```

```java
// File: src/main/java/com/example/carouselfy/repository/SlideRepository.java
package com.example.carouselfy.repository;

import com.example.carouselfy.entity.Slide;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;

@Repository
public interface SlideRepository extends JpaRepository<Slide, UUID> {
    List<Slide> findByCarouselIdOrderBySlideOrderAsc(UUID carouselId);
    void deleteByCarouselId(UUID carouselId);
}
```

```java
// File: src/main/java/com/example/carouselfy/repository/ExportLogRepository.java
package com.example.carouselfy.repository;

import com.example.carouselfy.entity.ExportLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.UUID;

@Repository
public interface ExportLogRepository extends JpaRepository<ExportLog, UUID> {
    long countByUserIdAndExportedAtAfter(UUID userId, LocalDateTime date);
}
```

#### 4.2.3 Data Transfer Objects (DTOs)

```java
// File: src/main/java/com/example/carouselfy/dto/SlideDto.java
package com.example.carouselfy.dto;

import com.example.carouselfy.entity.SlideType;
import lombok.Data;
import java.util.UUID;

@Data
public class SlideDto {
    private UUID id;
    private Integer slideOrder;
    private String title;
    private String content;
    private SlideType slideType;
    private String backgroundColor;
    private String textColor;
}
```

```java
// File: src/main/java/com/example/carouselfy/dto/CarouselRequestDto.java
package com.example.carouselfy.dto;

import lombok.Data;
import java.util.List;
import java.util.UUID;

@Data
public class CarouselRequestDto {
    private UUID userId;
    private String title;
    private String brandHandle;
    private String brandLogoUrl;
    private List<SlideDto> slides;
}
```

```java
// File: src/main/java/com/example/carouselfy/dto/CarouselResponseDto.java
package com.example.carouselfy.dto;

import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
public class CarouselResponseDto {
    private UUID id;
    private UUID userId;
    private String title;
    private String brandHandle;
    private String brandLogoUrl;
    private List<SlideDto> slides;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
```

```java
// File: src/main/java/com/example/carouselfy/dto/ErrorResponseDto.java
package com.example.carouselfy.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ErrorResponseDto {
    private LocalDateTime timestamp;
    private int status;
    private String error;
    private String message;
    private String path;
}
```

#### 4.2.4 Custom Exceptions & Global Handlers

```java
// File: src/main/java/com/example/carouselfy/exception/ResourceNotFoundException.java
package com.example.carouselfy.exception;

public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}
```

```java
// File: src/main/java/com/example/carouselfy/exception/BusinessException.java
package com.example.carouselfy.exception;

public class BusinessException extends RuntimeException {
    public BusinessException(String message) {
        super(message);
    }
}
```

```java
// File: src/main/java/com/example/carouselfy/exception/GlobalExceptionHandler.java
package com.example.carouselfy.exception;

import com.example.carouselfy.dto.ErrorResponseDto;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.context.request.WebRequest;

import java.time.LocalDateTime;

/**
 * ControllerAdvice captures and normalizes exceptions thrown anywhere in the system.
 * Explicitly prints and logs stack traces to ensure simple debugging.
 */
@Slf4j
@ControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponseDto> handleResourceNotFoundException(
            ResourceNotFoundException ex, WebRequest request) {
        log.error("Resource not found exception occurred: {}", ex.getMessage(), ex);
        ErrorResponseDto errorDetails = new ErrorResponseDto(
                LocalDateTime.now(),
                HttpStatus.NOT_FOUND.value(),
                HttpStatus.NOT_FOUND.getReasonPhrase(),
                ex.getMessage(),
                request.getDescription(false)
        );
        return new ResponseEntity<>(errorDetails, HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ErrorResponseDto> handleBusinessException(
            BusinessException ex, WebRequest request) {
        log.error("Business validation exception occurred: {}", ex.getMessage(), ex);
        ErrorResponseDto errorDetails = new ErrorResponseDto(
                LocalDateTime.now(),
                HttpStatus.BAD_REQUEST.value(),
                HttpStatus.BAD_REQUEST.getReasonPhrase(),
                ex.getMessage(),
                request.getDescription(false)
        );
        return new ResponseEntity<>(errorDetails, HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponseDto> handleGlobalException(
            Exception ex, WebRequest request) {
        log.error("An unexpected system exception occurred: {}", ex.getMessage(), ex);
        ErrorResponseDto errorDetails = new ErrorResponseDto(
                LocalDateTime.now(),
                HttpStatus.INTERNAL_SERVER_ERROR.value(),
                HttpStatus.INTERNAL_SERVER_ERROR.getReasonPhrase(),
                "An unexpected internal server error occurred. Check system logs.",
                ex.getMessage(), // Display internal message in development mode for easy debugging
                request.getDescription(false)
        );
        return new ResponseEntity<>(errorDetails, HttpStatus.INTERNAL_SERVER_ERROR);
    }
}
```

#### 4.2.5 PDF Generation Utility (OpenPDF)

```java
// File: src/main/java/com/example/carouselfy/util/PdfGenerator.java
package com.example.carouselfy.util;

import com.example.carouselfy.entity.Carousel;
import com.example.carouselfy.entity.Slide;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Font;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfWriter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;

/**
 * Handles slide-to-PDF compilation using OpenPDF.
 * Renders custom size layouts mapping to Instagram / LinkedIn ratios.
 */
@Slf4j
@Component
public class PdfGenerator {

    public byte[] generateCarouselPdf(Carousel carousel, List<Slide> slides) {
        log.info("Starting PDF generation for carousel ID: {}, title: '{}', slides count: {}", 
                 carousel.getId(), carousel.getTitle(), slides.size());

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            // LinkedIn/Instagram vertical aspect ratio: 4:5
            // 777.6 points width by 972.0 points height (corresponds to 1080x1350 units)
            float width = 777.6f;
            float height = 972.0f;
            Rectangle pageSize = new Rectangle(width, height);
            
            Document document = new Document(pageSize, 54f, 54f, 54f, 54f);
            PdfWriter.getInstance(document, out);
            document.open();

            for (int i = 0; i < slides.size(); i++) {
                Slide slide = slides.get(i);
                log.debug("Rendering slide index {} on new page. Slide ID: {}", i, slide.getId());

                if (i > 0) {
                    document.newPage();
                }

                // Header Brand Handle
                if (carousel.getBrandHandle() != null && !carousel.getBrandHandle().isEmpty()) {
                    Font brandFont = new Font(Font.HELVETICA, 14, Font.BOLD);
                    Paragraph brandHeader = new Paragraph(carousel.getBrandHandle(), brandFont);
                    brandHeader.setAlignment(Paragraph.ALIGN_LEFT);
                    document.add(brandHeader);
                    
                    // Spacer
                    document.add(new Paragraph("\n"));
                }

                // Add spacing structure
                document.add(new Paragraph("\n\n"));

                // Slide Title
                Font titleFont = new Font(Font.HELVETICA, 28, Font.BOLD);
                Paragraph titlePara = new Paragraph(slide.getTitle(), titleFont);
                titlePara.setAlignment(Paragraph.ALIGN_CENTER);
                document.add(titlePara);

                // Body Spacer
                document.add(new Paragraph("\n\n"));

                // Slide Main Content body
                Font contentFont = new Font(Font.HELVETICA, 18, Font.NORMAL);
                Paragraph contentPara = new Paragraph(slide.getContent(), contentFont);
                contentPara.setAlignment(Paragraph.ALIGN_CENTER);
                document.add(contentPara);

                // Footer Counter
                String counterText = (i + 1) + " / " + slides.size();
                Font counterFont = new Font(Font.HELVETICA, 12, Font.ITALIC);
                Paragraph counterPara = new Paragraph("\n\n\n" + counterText, counterFont);
                counterPara.setAlignment(Paragraph.ALIGN_RIGHT);
                document.add(counterPara);
            }

            document.close();
            log.info("Successfully generated PDF for carousel ID: {}, size: {} bytes", 
                     carousel.getId(), out.size());
            return out.toByteArray();
        } catch (DocumentException | IOException e) {
            log.error("Failed to generate PDF for carousel ID: {}. Error: {}", carousel.getId(), e.getMessage(), e);
            throw new RuntimeException("Error during PDF rendering: " + e.getMessage(), e);
        }
    }
}
```

#### 4.2.6 Service Layer Implementation

```java
// File: src/main/java/com/example/carouselfy/service/CarouselService.java
package com.example.carouselfy.service;

import com.example.carouselfy.dto.CarouselRequestDto;
import com.example.carouselfy.dto.CarouselResponseDto;
import com.example.carouselfy.dto.SlideDto;
import com.example.carouselfy.entity.Carousel;
import com.example.carouselfy.entity.Slide;
import com.example.carouselfy.entity.User;
import com.example.carouselfy.exception.ResourceNotFoundException;
import com.example.carouselfy.repository.CarouselRepository;
import com.example.carouselfy.repository.SlideRepository;
import com.example.carouselfy.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Manages carousel and slide entities CRUD lifecycle processes.
 * Adheres strictly to Spring transaction contexts and explicit logging.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CarouselService {

    private final CarouselRepository carouselRepository;
    private final SlideRepository slideRepository;
    private final UserRepository userRepository;

    @Transactional
    public CarouselResponseDto createCarousel(CarouselRequestDto requestDto) {
        log.info("Creating new carousel. Request user: {}", requestDto.getUserId());
        
        User user = userRepository.findById(requestDto.getUserId())
                .orElseThrow(() -> {
                    log.error("User not found with ID: {}", requestDto.getUserId());
                    return new ResourceNotFoundException("User not found with ID: " + requestDto.getUserId());
                });

        Carousel carousel = new Carousel();
        carousel.setUser(user);
        carousel.setTitle(requestDto.getTitle());
        carousel.setBrandHandle(requestDto.getBrandHandle());
        carousel.setBrandLogoUrl(requestDto.getBrandLogoUrl());
        
        Carousel savedCarousel = carouselRepository.save(carousel);
        log.info("Saved base carousel entity with ID: {}", savedCarousel.getId());

        List<Slide> savedSlides = new ArrayList<>();
        if (requestDto.getSlides() != null && !requestDto.getSlides().isEmpty()) {
            int order = 0;
            for (SlideDto slideDto : requestDto.getSlides()) {
                Slide slide = new Slide();
                slide.setCarousel(savedCarousel);
                slide.setSlideOrder(order++);
                slide.setTitle(slideDto.getTitle());
                slide.setContent(slideDto.getContent());
                slide.setSlideType(slideDto.getSlideType());
                slide.setBackgroundColor(slideDto.getBackgroundColor());
                slide.setTextColor(slideDto.getTextColor());
                savedSlides.add(slideRepository.save(slide));
            }
            log.info("Saved {} slides for carousel ID: {}", savedSlides.size(), savedCarousel.getId());
        }

        return mapToResponseDto(savedCarousel, savedSlides);
    }

    @Transactional(readOnly = true)
    public CarouselResponseDto getCarouselById(UUID id) {
        log.info("Fetching carousel by ID: {}", id);
        Carousel carousel = carouselRepository.findById(id)
                .orElseThrow(() -> {
                    log.error("Carousel not found with ID: {}", id);
                    return new ResourceNotFoundException("Carousel not found with ID: " + id);
                });
        
        List<Slide> slides = slideRepository.findByCarouselIdOrderBySlideOrderAsc(id);
        return mapToResponseDto(carousel, slides);
    }

    @Transactional(readOnly = true)
    public List<CarouselResponseDto> getCarouselsByUserId(UUID userId) {
        log.info("Fetching all carousels for user ID: {}", userId);
        if (!userRepository.existsById(userId)) {
            log.error("User not found with ID: {}", userId);
            throw new ResourceNotFoundException("User not found with ID: " + userId);
        }
        
        List<Carousel> carousels = carouselRepository.findByUserIdOrderByUpdatedAtDesc(userId);
        return carousels.stream().map(carousel -> {
            List<Slide> slides = slideRepository.findByCarouselIdOrderBySlideOrderAsc(carousel.getId());
            return mapToResponseDto(carousel, slides);
        }).collect(Collectors.toList());
    }

    @Transactional
    public CarouselResponseDto updateCarousel(UUID id, CarouselRequestDto requestDto) {
        log.info("Updating carousel with ID: {}", id);
        Carousel carousel = carouselRepository.findById(id)
                .orElseThrow(() -> {
                    log.error("Carousel not found with ID: {}", id);
                    return new ResourceNotFoundException("Carousel not found with ID: " + id);
                });

        carousel.setTitle(requestDto.getTitle());
        carousel.setBrandHandle(requestDto.getBrandHandle());
        carousel.setBrandLogoUrl(requestDto.getBrandLogoUrl());
        
        Carousel updatedCarousel = carouselRepository.save(carousel);
        log.info("Updated base carousel entity with ID: {}", updatedCarousel.getId());

        // Sync logic: flush old slides, populate new layout
        slideRepository.deleteByCarouselId(id);
        log.debug("Deleted existing slides for carousel ID: {} to sync updates", id);

        List<Slide> savedSlides = new ArrayList<>();
        if (requestDto.getSlides() != null && !requestDto.getSlides().isEmpty()) {
            int order = 0;
            for (SlideDto slideDto : requestDto.getSlides()) {
                Slide slide = new Slide();
                slide.setCarousel(updatedCarousel);
                slide.setSlideOrder(order++);
                slide.setTitle(slideDto.getTitle());
                slide.setContent(slideDto.getContent());
                slide.setSlideType(slideDto.getSlideType());
                slide.setBackgroundColor(slideDto.getBackgroundColor());
                slide.setTextColor(slideDto.getTextColor());
                savedSlides.add(slideRepository.save(slide));
            }
            log.info("Successfully updated and synched {} slides for carousel ID: {}", savedSlides.size(), updatedCarousel.getId());
        }

        return mapToResponseDto(updatedCarousel, savedSlides);
    }

    @Transactional
    public void deleteCarousel(UUID id) {
        log.info("Deleting carousel with ID: {}", id);
        Carousel carousel = carouselRepository.findById(id)
                .orElseThrow(() -> {
                    log.error("Carousel not found with ID: {}", id);
                    return new ResourceNotFoundException("Carousel not found with ID: " + id);
                });
        carouselRepository.delete(carousel);
        log.info("Successfully deleted carousel and cascading slides for ID: {}", id);
    }

    private CarouselResponseDto mapToResponseDto(Carousel carousel, List<Slide> slides) {
        CarouselResponseDto responseDto = new CarouselResponseDto();
        responseDto.setId(carousel.getId());
        responseDto.setUserId(carousel.getUser().getId());
        responseDto.setTitle(carousel.getTitle());
        responseDto.setBrandHandle(carousel.getBrandHandle());
        responseDto.setBrandLogoUrl(carousel.getBrandLogoUrl());
        responseDto.setCreatedAt(carousel.getCreatedAt());
        responseDto.setUpdatedAt(carousel.getUpdatedAt());

        List<SlideDto> slideDtos = slides.stream().map(slide -> {
            SlideDto slideDto = new SlideDto();
            slideDto.setId(slide.getId());
            slideDto.setSlideOrder(slide.getSlideOrder());
            slideDto.setTitle(slide.getTitle());
            slideDto.setContent(slide.getContent());
            slideDto.setSlideType(slide.getSlideType());
            slideDto.setBackgroundColor(slide.getBackgroundColor());
            slideDto.setTextColor(slide.getTextColor());
            return slideDto;
        }).collect(Collectors.toList());

        responseDto.setSlides(slideDtos);
        return responseDto;
    }
}
```

```java
// File: src/main/java/com/example/carouselfy/service/ExportService.java
package com.example.carouselfy.service;

import com.example.carouselfy.entity.Carousel;
import com.example.carouselfy.entity.ExportLog;
import com.example.carouselfy.entity.Slide;
import com.example.carouselfy.entity.User;
import com.example.carouselfy.exception.BusinessException;
import com.example.carouselfy.exception.ResourceNotFoundException;
import com.example.carouselfy.repository.CarouselRepository;
import com.example.carouselfy.repository.ExportLogRepository;
import com.example.carouselfy.repository.SlideRepository;
import com.example.carouselfy.repository.UserRepository;
import com.example.carouselfy.util.PdfGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Handles binary conversion request validations.
 * Enforces monetization metrics limiting FREE tier users.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ExportService {

    private final CarouselRepository carouselRepository;
    private final SlideRepository slideRepository;
    private final UserRepository userRepository;
    private final ExportLogRepository exportLogRepository;
    private final PdfGenerator pdfGenerator;

    @Transactional
    public byte[] exportCarouselAsPdf(UUID carouselId, UUID userId) {
        log.info("Running export validations. Carousel: {}, User: {}", carouselId, userId);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + userId));

        Carousel carousel = carouselRepository.findById(carouselId)
                .orElseThrow(() -> new ResourceNotFoundException("Carousel not found with ID: " + carouselId));

        if (!carousel.getUser().getId().equals(userId)) {
            log.error("Permission mismatch. Carousel owner is: {}, request is by: {}", 
                      carousel.getUser().getId(), userId);
            throw new BusinessException("You are not authorized to export this carousel.");
        }

        // Limit free-tier users to 5 exports per month
        if (user.getTier() == com.example.carouselfy.entity.UserTier.FREE) {
            long currentMonthExports = countCurrentMonthExports(userId);
            log.info("Free user export verification. Current count: {}", currentMonthExports);
            
            if (currentMonthExports >= 5) {
                log.warn("Free tier user {} has hit their limit of 5 exports this month.", userId);
                throw new BusinessException("Monthly export limit reached (5/5). Upgrade to PRO for unlimited exports.");
            }
        }

        List<Slide> slides = slideRepository.findByCarouselIdOrderBySlideOrderAsc(carouselId);
        if (slides.isEmpty()) {
            log.error("Carousel ID: {} has no slides. Rejecting export.", carouselId);
            throw new BusinessException("Cannot export a empty carousel deck.");
        }

        byte[] pdfContent = pdfGenerator.generateCarouselPdf(carousel, slides);

        // Record log to track limits
        ExportLog logEntry = new ExportLog();
        logEntry.setCarousel(carousel);
        logEntry.setUser(user);
        logEntry.setFormat("PDF");
        exportLogRepository.save(logEntry);
        log.info("Saved Export Log entry for user ID: {}", userId);

        return pdfContent;
    }

    private long countCurrentMonthExports(UUID userId) {
        LocalDateTime startOfMonth = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        return exportLogRepository.countByUserIdAndExportedAtAfter(userId, startOfMonth);
    }
}
```

#### 4.2.7 Controller Layer (CORS and REST Endpoints)

```java
// File: src/main/java/com/example/carouselfy/controller/CarouselController.java
package com.example.carouselfy.controller;

import com.example.carouselfy.dto.CarouselRequestDto;
import com.example.carouselfy.dto.CarouselResponseDto;
import com.example.carouselfy.service.CarouselService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/carousels")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class CarouselController {

    private final CarouselService carouselService;

    @PostMapping
    public ResponseEntity<CarouselResponseDto> createCarousel(@RequestBody CarouselRequestDto requestDto) {
        log.info("REST: Request to create carousel titled: '{}'", requestDto.getTitle());
        CarouselResponseDto response = carouselService.createCarousel(requestDto);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    public ResponseEntity<CarouselResponseDto> getCarouselById(@PathVariable UUID id) {
        log.info("REST: Request to fetch carousel: {}", id);
        CarouselResponseDto response = carouselService.getCarouselById(id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<CarouselResponseDto>> getCarouselsByUserId(@PathVariable UUID userId) {
        log.info("REST: Request to fetch user carousels list. User: {}", userId);
        List<CarouselResponseDto> responses = carouselService.getCarouselsByUserId(userId);
        return ResponseEntity.ok(responses);
    }

    @PutMapping("/{id}")
    public ResponseEntity<CarouselResponseDto> updateCarousel(
            @PathVariable UUID id, 
            @RequestBody CarouselRequestDto requestDto) {
        log.info("REST: Request to update carousel: {}", id);
        CarouselResponseDto response = carouselService.updateCarousel(id, requestDto);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCarousel(@PathVariable UUID id) {
        log.info("REST: Request to delete carousel: {}", id);
        carouselService.deleteCarousel(id);
        return ResponseEntity.noContent().build();
    }
}
```

```java
// File: src/main/java/com/example/carouselfy/controller/ExportController.java
package com.example.carouselfy.controller;

import com.example.carouselfy.service.ExportService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/exports")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ExportController {

    private final ExportService exportService;

    @GetMapping("/pdf/{carouselId}")
    public ResponseEntity<byte[]> exportCarouselToPdf(
            @PathVariable UUID carouselId, 
            @RequestParam UUID userId) {
        log.info("REST: Download PDF requested. Carousel: {}, User: {}", carouselId, userId);
        byte[] pdfBytes = exportService.exportCarouselAsPdf(carouselId, userId);
        
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDispositionFormData("attachment", "carousel_" + carouselId + ".pdf");
        headers.setContentLength(pdfBytes.length);

        return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
    }
}
```

---

### 4.3 React Frontend Architecture

#### 4.3.1 Service Layer (`api.js` & `carouselService.js`)

```javascript
// File: src/services/api.js
import axios from 'axios';

// Create AXIOS instance configured to target Spring Boot dev URL
const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor to format errors and print verbose trace alerts to developer console
API.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Network Exception Intercepted:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });
    return Promise.reject(error);
  }
);

export default API;
```

```javascript
// File: src/services/carouselService.js
import API from './api';

export const carouselService = {
  createCarousel: async (carouselData) => {
    const response = await API.post('/carousels', carouselData);
    return response.data;
  },

  getCarouselById: async (id) => {
    const response = await API.get(`/carousels/${id}`);
    return response.data;
  },

  getCarouselsByUserId: async (userId) => {
    const response = await API.get(`/carousels/user/${userId}`);
    return response.data;
  },

  updateCarousel: async (id, carouselData) => {
    const response = await API.put(`/carousels/${id}`, carouselData);
    return response.data;
  },

  deleteCarousel: async (id) => {
    const response = await API.delete(`/carousels/${id}`);
    return response.data;
  },

  downloadPdf: async (carouselId, userId) => {
    const response = await API.get(`/exports/pdf/${carouselId}`, {
      params: { userId },
      responseType: 'blob', // Treat response as a raw file data stream
    });
    return response.data;
  },
};
```

#### 4.3.2 Custom React State Hook

```javascript
// File: src/hooks/useCarouselEditor.js
import { useState, useCallback } from 'react';

const DEFAULT_SLIDE = {
  title: 'Enter Header Title',
  content: 'Input slide body details. Keep it brief to maintain high reader conversion...',
  slideType: 'CONTENT',
  backgroundColor: '#3b82f6', // Tailwind blue-500 default
  textColor: '#ffffff',
};

/**
 * Encapsulates the visual state of the slide organizer.
 * Implements modifications locally prior to database submissions.
 */
export const useCarouselEditor = (initialData = null) => {
  const [title, setTitle] = useState(initialData?.title || 'My First Carousel');
  const [brandHandle, setBrandHandle] = useState(initialData?.brandHandle || '@creator_handle');
  const [slides, setSlides] = useState(initialData?.slides || [
    { ...DEFAULT_SLIDE, title: 'Hook Slide (Welcome)', slideType: 'INTRO', backgroundColor: '#1e3a8a' }, // Deep Blue INTRO
  ]);
  const [activeIndex, setActiveIndex] = useState(0);

  const addSlide = useCallback(() => {
    setSlides((prev) => [...prev, { ...DEFAULT_SLIDE }]);
    setActiveIndex(slides.length);
  }, [slides.length]);

  const updateSlide = useCallback((index, field, value) => {
    setSlides((prev) =>
      prev.map((slide, idx) => (idx === index ? { ...slide, [field]: value } : slide))
    );
  }, []);

  const deleteSlide = useCallback((index) => {
    if (slides.length <= 1) return; // Prevent deleting the last slide
    setSlides((prev) => prev.filter((_, idx) => idx !== index));
    setActiveIndex((prev) => (prev >= index ? Math.max(0, prev - 1) : prev));
  }, [slides.length]);

  const moveSlide = useCallback((fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= slides.length) return;
    setSlides((prev) => {
      const updated = [...prev];
      const [removed] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, removed);
      return updated;
    });
    setActiveIndex(toIndex);
  }, [slides.length]);

  return {
    title,
    setTitle,
    brandHandle,
    setBrandHandle,
    slides,
    setSlides,
    activeIndex,
    setActiveIndex,
    addSlide,
    updateSlide,
    deleteSlide,
    moveSlide,
  };
};
```

#### 4.3.3 UI Components & Visual Canvas Page

```jsx
// File: src/components/SlidePreview.jsx
import React from 'react';

/**
 * High-fidelity representation of a social media portrait slide.
 * Visual layout matches vertical aspects designed on backend.
 */
export const SlidePreview = ({ slide, brandHandle }) => {
  const containerStyle = {
    backgroundColor: slide.backgroundColor || '#3b82f6',
    color: slide.textColor || '#ffffff',
    aspectRatio: '4 / 5', // Standard 1080x1350 vertical aspect ratio representation
  };

  return (
    <div 
      style={containerStyle} 
      className="w-full max-w-sm rounded-xl shadow-2xl flex flex-col justify-between p-8 relative overflow-hidden transition-all duration-300 border border-gray-100"
    >
      {/* Brand Header */}
      <div className="flex items-center space-x-2 opacity-80">
        <span className="text-sm font-semibold tracking-wider">{brandHandle}</span>
      </div>

      {/* Main Slide Content */}
      <div className="flex flex-col justify-center flex-grow py-6 text-center">
        <h2 className="text-2xl font-black mb-4 leading-tight tracking-tight uppercase">
          {slide.title || 'Untitled Slide'}
        </h2>
        <p className="text-lg font-medium leading-relaxed opacity-90 whitespace-pre-line">
          {slide.content || 'Start writing...'}
        </p>
      </div>

      {/* Slide Footer */}
      <div className="flex justify-between items-center text-xs opacity-75 font-mono">
        <span>Swipe &gt;&gt;</span>
        <span className="bg-white/20 px-2 py-1 rounded">Slide {slide.slideType}</span>
      </div>
    </div>
  );
};
```

```jsx
// File: src/pages/CarouselEditor.jsx
import React, { useState } from 'react';
import { useCarouselEditor } from '../hooks/useCarouselEditor';
import { SlidePreview } from '../components/SlidePreview';
import { carouselService } from '../services/carouselService';

// Seed User ID matches user inserted by PostgreSQL schema.sql setup script
const POC_USER_ID = 'c1a85b9b-8d6e-44d7-a50d-d41982b6e147';

export const CarouselEditor = () => {
  const {
    title,
    setTitle,
    brandHandle,
    setBrandHandle,
    slides,
    activeIndex,
    setActiveIndex,
    addSlide,
    updateSlide,
    deleteSlide,
    moveSlide,
  } = useCarouselEditor();

  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const currentSlide = slides[activeIndex];

  const handleSave = async () => {
    setIsSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const payload = {
        userId: POC_USER_ID,
        title,
        brandHandle,
        slides,
      };
      await carouselService.createCarousel(payload);
      setSuccessMsg('Carousel draft synchronized successfully with PostgreSQL!');
    } catch (err) {
      setErrorMsg('Failed to save carousel. View developer console for stack details.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePdfExport = async () => {
    setIsSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      // Step A: Sync current modifications to the Database
      const payload = {
        userId: POC_USER_ID,
        title,
        brandHandle,
        slides,
      };
      const savedCarousel = await carouselService.createCarousel(payload);
      
      // Step B: Trigger PDF generation binary download from backend
      const pdfBlob = await carouselService.downloadPdf(savedCarousel.id, POC_USER_ID);
      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${title.replace(/\s+/g, '_')}_carousel.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setSuccessMsg('PDF compiled and downloaded successfully!');
    } catch (err) {
      // Detect monetization limit exceeded returned from exception handler
      if (err.response?.status === 400 && err.response?.data?.message?.includes('limit')) {
        setErrorMsg('Monetization limit reached: Free accounts are capped at 5 exports per month.');
      } else {
        setErrorMsg('Failed to compile PDF. Check server console logs.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      {/* Navbar Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center shadow-xs">
        <div className="flex items-center space-x-3">
          <span className="text-2xl font-black tracking-tight text-blue-600">🎠 CAROUSELFY</span>
          <span className="bg-gray-100 text-gray-700 text-xs font-bold px-2 py-0.5 rounded uppercase">POC Developer Build</span>
        </div>
        <div className="flex items-center space-x-3">
          <button 
            onClick={handleSave} 
            disabled={isSaving}
            className="px-4 py-2 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save Draft'}
          </button>
          <button 
            onClick={handlePdfExport}
            disabled={isSaving}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg shadow-sm hover:bg-blue-700 disabled:opacity-50"
          >
            Export PDF (Ready for LinkedIn)
          </button>
        </div>
      </header>

      {/* Workspace Editor Grid */}
      <div className="flex-grow flex flex-col lg:flex-row overflow-hidden">
        
        {/* Left Drawer - Slide Organizer */}
        <aside className="w-full lg:w-64 bg-white border-r border-gray-200 p-4 flex flex-col justify-between shrink-0">
          <div>
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Slides Deck</h3>
            <div className="space-y-2 max-h-[250px] lg:max-h-[500px] overflow-y-auto pr-1">
              {slides.map((slide, idx) => (
                <div 
                  key={idx} 
                  onClick={() => setActiveIndex(idx)}
                  className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                    idx === activeIndex 
                      ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold' 
                      : 'border-gray-200 hover:border-gray-300 text-gray-700'
                  }`}
                >
                  <div className="text-xs text-gray-500 mb-1">Slide #{idx + 1}</div>
                  <div className="truncate text-sm">{slide.title || 'Untitled Slide'}</div>
                </div>
              ))}
            </div>
            <button 
              onClick={addSlide}
              className="mt-4 w-full py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 font-semibold text-sm border border-dashed border-gray-300 rounded-lg transition-colors"
            >
              + Add New Slide
            </button>
          </div>

          <div className="pt-4 border-t border-gray-100">
            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Branding Handle</label>
            <input 
              type="text" 
              value={brandHandle} 
              onChange={(e) => setBrandHandle(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </aside>

        {/* Center Sandbox Canvas */}
        <main className="flex-grow bg-gray-100 p-8 flex flex-col items-center justify-center relative">
          {errorMsg && (
            <div className="absolute top-4 left-4 right-4 bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm shadow-sm">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="absolute top-4 left-4 right-4 bg-emerald-100 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-lg text-sm shadow-sm">
              {successMsg}
            </div>
          )}

          <div className="w-full max-w-md flex flex-col items-center">
            <SlidePreview slide={currentSlide} brandHandle={brandHandle} />
            <div className="flex space-x-6 mt-6 text-sm text-gray-500 font-semibold">
              <button 
                onClick={() => moveSlide(activeIndex, activeIndex - 1)}
                disabled={activeIndex === 0}
                className="hover:text-blue-600 disabled:opacity-30 transition-colors"
              >
                ← Slide Left
              </button>
              <span>Slide {activeIndex + 1} of {slides.length}</span>
              <button 
                onClick={() => moveSlide(activeIndex, activeIndex + 1)}
                disabled={activeIndex === slides.length - 1}
                className="hover:text-blue-600 disabled:opacity-30 transition-colors"
              >
                Slide Right →
              </button>
            </div>
          </div>
        </main>

        {/* Right Drawer - slide fields */}
        <section className="w-full lg:w-80 bg-white border-l border-gray-200 p-6 shrink-0">
          <h3 className="text-base font-bold text-gray-800 mb-6">Modify Slide #{activeIndex + 1}</h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Header Title Text</label>
              <input 
                type="text" 
                value={currentSlide.title} 
                onChange={(e) => updateSlide(activeIndex, 'title', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Content Text Body</label>
              <textarea 
                rows="4"
                value={currentSlide.content} 
                onChange={(e) => updateSlide(activeIndex, 'content', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Background Hex Color</label>
              <div className="flex space-x-2">
                <input 
                  type="color" 
                  value={currentSlide.backgroundColor} 
                  onChange={(e) => updateSlide(activeIndex, 'backgroundColor', e.target.value)}
                  className="w-10 h-10 border border-gray-300 rounded cursor-pointer"
                />
                <input 
                  type="text" 
                  value={currentSlide.backgroundColor} 
                  onChange={(e) => updateSlide(activeIndex, 'backgroundColor', e.target.value)}
                  className="flex-grow px-3 py-2 border border-gray-300 rounded-lg text-sm uppercase"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Text Hex Color</label>
              <div className="flex space-x-2">
                <input 
                  type="color" 
                  value={currentSlide.textColor} 
                  onChange={(e) => updateSlide(activeIndex, 'textColor', e.target.value)}
                  className="w-10 h-10 border border-gray-300 rounded cursor-pointer"
                />
                <input 
                  type="text" 
                  value={currentSlide.textColor} 
                  onChange={(e) => updateSlide(activeIndex, 'textColor', e.target.value)}
                  className="flex-grow px-3 py-2 border border-gray-300 rounded-lg text-sm uppercase"
                />
              </div>
            </div>

            <div className="pt-6 border-t border-gray-100 flex justify-between">
              <button 
                onClick={() => deleteSlide(activeIndex)}
                disabled={slides.length <= 1}
                className="text-sm font-bold text-red-600 hover:text-red-700 disabled:opacity-30 transition-colors"
              >
                Delete Slide
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
```

---

## 5. Verification Method

To verify the POC once built by the implementer, follow these diagnostic procedures:

### 5.1 Backend Verification

1. **Verify Compilation and Package Quality**:
   Execute the Maven build script to check compile safety and unit tests:
   ```bash
   ./mvnw clean test
   ```
2. **Launch Application Locally**:
   Run the Spring Boot application locally:
   ```bash
   ./mvnw spring-boot:run
   ```
3. **Database schema check**:
   Log in to the PostgreSQL prompt and run:
   ```sql
   \dt
   SELECT * FROM users;
   ```
   *Expected outcome*: Output lists tables `users`, `carousels`, `slides`, `export_logs` and displays the seeded `creator_jane` record with ID `c1a85b9b-8d6e-44d7-a50d-d41982b6e147`.
4. **Trigger PDF API Endpoint Test**:
   Generate a test carousel using `curl`:
   ```bash
   curl -X POST http://localhost:8080/api/carousels \
     -H "Content-Type: application/json" \
     -d "{\"userId\": \"c1a85b9b-8d6e-44d7-a50d-d41982b6e147\", \"title\": \"API Test\", \"brandHandle\": \"@test\", \"slides\": [{\"title\": \"First Slide\", \"content\": \"Hello world\", \"slideType\": \"INTRO\", \"backgroundColor\": \"#1e3a8a\", \"textColor\": \"#ffffff\"}]}"
   ```
   *Expected outcome*: JSON response with generated carousel `id` and HTTP Status 201.
5. **Verify Monetization Export Limit (Rate Limiting)**:
   Call the export PDF endpoint multiple times (more than 5 times):
   ```bash
   curl -I "http://localhost:8080/api/exports/pdf/<CAROUSEL_ID>?userId=c1a85b9b-8d6e-44d7-a50d-d41982b6e147"
   ```
   *Expected outcome*: The first 5 requests return status code 200 OK. The 6th request must trigger a 400 Bad Request with a message containing `"Monthly export limit reached"`.

### 5.2 Frontend Verification

1. **Vite Development Server Launch**:
   Run the frontend setup locally:
   ```bash
   npm install
   npm run dev
   ```
2. **Visual Slide Addition and Ordering**:
   - Open browser at the local server address (e.g. `http://localhost:5173`).
   - Click **"+ Add New Slide"**. Ensure a new slide index is appended.
   - Click **"Move Right"** or **"Slide Left"** and verify that active slide sequencing order changes visually.
3. **Draft Serialization Verification**:
   - Modify slide text content. Click **"Save Draft"**.
   - Check the Spring Boot application logs.
   *Expected console print pattern*:
   ```
   [INFO] com.example.carouselfy.controller.CarouselController - REST: Request to create carousel titled: '...'
   [INFO] com.example.carouselfy.service.CarouselService - Creating new carousel. Request user: ...
   ```
4. **Binary Export Verification**:
   - Click **"Export PDF"**. Verify that browser initiates a file download ending in `.pdf`.
   - Open the downloaded document. Confirm layout contains custom aspect ratios (portrait size 4:5) matching slide configurations.

---

## 6. Implementation Step-by-Step Plan

The next stage implementer should follow these sequentially partitioned steps:

1. **Step 1: Database Initialization & Project Bootstrapping**
   - Create a clean directory structure conforming to Spring layout rules.
   - Configure PostgreSQL integration parameters in `application.properties`.
   - Write `schema.sql` inside `src/main/resources` to initialize database structures and seed `creator_jane`.

2. **Step 2: Backend Domain Classes & Repositories**
   - Write Lombok-annotated Entity model classes (`User`, `Carousel`, `Slide`, `ExportLog`).
   - Create repository interfaces matching JpaRepository interfaces.

3. **Step 3: Service Logic, Exception Layer & OpenPDF Utility**
   - Implement the `PdfGenerator` class using the open-source OpenPDF package.
   - Implement exception models (`ResourceNotFoundException`, `BusinessException`) and map them inside `GlobalExceptionHandler`.
   - Build business methods inside `CarouselService` and `ExportService` incorporating monthly user usage count lookups.

4. **Step 4: API REST Controllers**
   - Write `CarouselController` and `ExportController` with explicit logging, CORS mapping, and error boundary tests.

5. **Step 5: React Scaffold & Axios Setup**
   - Initialize Vite template. Set up Tailwind CSS formatting presets.
   - Write `src/services/api.js` and `src/services/carouselService.js` separating UI layouts from network interceptors.

6. **Step 6: Frontend Pages & Slide Custom Hooks**
   - Write state logic hooks inside `src/hooks/useCarouselEditor.js`.
   - Build `SlidePreview.jsx` component and integrate properties editing forms inside `CarouselEditor.jsx`.
   - Compile integration tests to verify successful end-to-end PDF downloading.
