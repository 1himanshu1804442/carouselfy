# Handoff Report — Explorer 1

**Milestone 1: Project Setup**  
**Target Path**: `C:\Users\hy180\Desktop\money_maker_poc\.agents\teamwork_preview_explorer_m1_1\handoff.md`

---

## 1. Observation

Based on detailed direct inspection of the codebase workspace, the following configurations and specifications were observed:

### A. Context Users (from `tests/test_carousel.py` lines 18-24):
```python
# User A (FREE): Monthly limit of 5 exports.
USER_A_FREE = "c1a85b9b-8d6e-44d7-a50d-d41982b6e147"
# User B (FREE): Secondary user for multi-user isolation tests.
USER_B_FREE = "f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f"
# User C (PRO): Exempt from monthly export limits.
USER_C_PRO = "d2b512ba-7711-4a11-b552-09f1d1982b70"
```

### B. REST Endpoints (from `PROJECT.md` lines 27-70 and `tests/test_carousel.py` line 36, 51, 52):
- Base Endpoint: `http://localhost:8080/api`
- CORS Config: Open access origins (`*`)
- Sync Drafts: `POST /api/carousels` and `PUT /api/carousels/{id}` (payload: `CarouselRequestDto`, response: `CarouselResponseDto`)
- Retrieve Users Drafts: `GET /api/carousels/user/{userId}` (response: list of `CarouselResponseDto`)
- Retrieve Single Draft: `GET /api/carousels/{id}` (response: `CarouselResponseDto`)
- Delete Draft: `DELETE /api/carousels/{id}` (response: `204 No Content`)
- Export PDF Binary: `GET /api/exports/pdf/{carouselId}?userId={userId}` (response: raw binary stream, header `Content-Disposition: attachment; filename="carousel_{id}.pdf"`)
- Database Reset API hook: `POST /api/test/reset` (truncates tables and seeds default user UUIDs to guarantee test case isolation)

### C. Validation Error Message Boundary (from `tests/test_carousel.py` lines 474, 511, 825):
- Empty carousel export message: `"Cannot export a empty carousel deck."`
- Limit reached export message: `"Monthly export limit reached (5/5). Upgrade to PRO for unlimited exports."`
- Unauthorized user export message: `"You are not authorized to export this carousel."`

---

## 2. Logic Chain

1. **UUID Mapping**: The tests utilize hardcoded UUIDs for User A, User B, and User C. Therefore, our `schema.sql` database seeds must insert exactly these three records into the `users` table with correct UUIDs and tier fields.
2. **Cascading and Retention Policy**: 
   - Deleting a user should delete their carousels, slides, and export logs (`ON DELETE CASCADE`).
   - Deleting a carousel draft should delete its slides (`ON DELETE CASCADE`).
   - Crucially, deleting a carousel must **not** delete its historical export logs, otherwise the user's monthly quota count is decremented (violating E2E test `test_t3_deletion_retains_limits`). Thus, `export_logs.carousel_id` must use `ON DELETE SET NULL`.
3. **Concurrency Control**: 
   - `test_t3_concurrency_race_condition` issues 6 simultaneous export requests for a FREE user. Exactly 5 must return `200 OK` and exactly 1 must return `400 Bad Request`.
   - To achieve this, the Spring Boot backend must synchronize the quota check and logging sequence. We propose serializing this check using a `ConcurrentHashMap` with user-level synchronization locks in `ExportServiceImpl.java`.
4. **Clean Code Layout**:
   - Backend requires a strict Controller -> Service -> Repository layered architecture (per `user_global` rules).
   - Frontend requires Vite, package.json dependencies, api.js separation, custom useCarouselEditor hook, and the 4:5 visual aspect ratio canvas.

---

## 3. Caveats

- **Network Restrictive Workspace**: We are operating in `CODE_ONLY` network mode; external repository downloads (Maven Central, NPM Registry) were not executed. Configs are written using stable, standardized dependency versions.
- **Local Database Setup**: Assumes a PostgreSQL server is running locally on port 5432 with database name `money_maker_poc` and credentials `postgres`/`postgres`. Standard system environment variable overrides should be allowed.

---

## 4. Conclusion & Proposed Setup

The following sections define the exact proposed files, layout, configurations, database scripts, and structures for the project implementation.

### A. Proposed Directory Structures

```
C:\Users\hy180\Desktop\money_maker_poc\
├── backend/
│   ├── src/main/java/com/example/carouselfy/
│   │   ├── CarouselfyApplication.java
│   │   ├── entity/
│   │   │   ├── User.java
│   │   │   ├── Carousel.java
│   │   │   ├── Slide.java
│   │   │   └── ExportLog.java
│   │   ├── repository/
│   │   │   ├── UserRepository.java
│   │   │   ├── CarouselRepository.java
│   │   │   ├── SlideRepository.java
│   │   │   └── ExportLogRepository.java
│   │   ├── dto/
│   │   │   ├── SlideDto.java
│   │   │   ├── CarouselRequestDto.java
│   │   │   ├── CarouselResponseDto.java
│   │   │   └── ErrorResponseDto.java
│   │   ├── exception/
│   │   │   ├── BusinessException.java
│   │   │   ├── ResourceNotFoundException.java
│   │   │   └── GlobalExceptionHandler.java
│   │   ├── service/
│   │   │   ├── CarouselService.java
│   │   │   ├── CarouselServiceImpl.java
│   │   │   ├── ExportService.java
│   │   │   └── ExportServiceImpl.java
│   │   ├── util/
│   │   │   └── PdfGenerator.java
│   │   └── controller/
│   │       ├── CarouselController.java
│   │       ├── ExportController.java
│   │       └── TestController.java
│   ├── src/main/resources/
│   │   ├── application.properties
│   │   └── schema.sql
│   └── pom.xml
└── frontend/
    ├── src/
    │   ├── components/
    │   │   └── SlidePreview.jsx
    │   ├── pages/
    │   │   └── CarouselEditor.jsx
    │   ├── services/
    │   │   ├── api.js
    │   │   └── carouselService.js
    │   ├── hooks/
    │   │   └── useCarouselEditor.js
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── package.json
    └── vite.config.js
```

---

### B. Backend Maven Build Configuration (`backend/pom.xml`)

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.3.0</version>
        <relativePath/> <!-- lookup parent from repository -->
    </parent>

    <groupId>com.example</groupId>
    <artifactId>carouselfy</artifactId>
    <version>0.0.1-SNAPSHOT</version>
    <name>carouselfy</name>
    <description>LinkedIn/Instagram PDF Carousel Generator Backend</description>

    <properties>
        <java.version>17</java.version>
        <openpdf.version>1.3.30</openpdf.version>
    </properties>

    <dependencies>
        <!-- Spring Boot Web Starter for REST API -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- Spring Boot JPA Starter for Repository Bindings -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>

        <!-- PostgreSQL Database Driver -->
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- Lombok Developer Tool -->
        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <optional>true</optional>
        </dependency>

        <!-- OpenPDF for Standard Portrait/Vertical Carousel PDF compilation -->
        <dependency>
            <groupId>com.github.librepdf</groupId>
            <artifactId>openpdf</artifactId>
            <version>${openpdf.version}</version>
        </dependency>

        <!-- Spring Boot Starter Test -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <!-- Spring Boot Build plugin -->
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
                <configuration>
                    <excludes>
                        <exclude>
                            <groupId>org.projectlombok</groupId>
                            <artifactId>lombok</artifactId>
                        </exclude>
                    </excludes>
                </configuration>
            </plugin>
        </plugins>
    </build>
</project>
```

---

### C. Backend Application Configurations (`backend/src/main/resources/application.properties`)

```properties
# Server configuration settings
server.port=8080
server.servlet.context-path=

# PostgreSQL Database connection configurations
spring.datasource.url=jdbc:postgresql://localhost:5432/money_maker_poc
spring.datasource.username=postgres
spring.datasource.password=postgres
spring.datasource.driver-class-name=org.postgresql.Driver

# JPA and Hibernate configs
spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect
spring.jpa.hibernate.ddl-auto=none
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.format_sql=true

# Database schema initializations (triggers schema.sql script on start)
spring.sql.init.mode=always
spring.sql.init.schema-locations=classpath:schema.sql
```

---

### D. Database SQL Initialize & Seeds (`backend/src/main/resources/schema.sql`)

```sql
-- Drop tables using CASCADE to prevent foreign key errors
DROP TABLE IF EXISTS export_logs CASCADE;
DROP TABLE IF EXISTS slides CASCADE;
DROP TABLE IF EXISTS carousels CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Create Users table
CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    tier VARCHAR(50) NOT NULL
);

-- Create Carousels table
CREATE TABLE carousels (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    brand_handle VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_carousel_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create Slides table
CREATE TABLE slides (
    id UUID PRIMARY KEY,
    carousel_id UUID NOT NULL,
    slide_order INT NOT NULL,
    title VARCHAR(255),
    content TEXT,
    slide_type VARCHAR(50) NOT NULL,
    background_color VARCHAR(7) DEFAULT '#ffffff',
    text_color VARCHAR(7) DEFAULT '#000000',
    CONSTRAINT fk_slide_carousel FOREIGN KEY (carousel_id) REFERENCES carousels(id) ON DELETE CASCADE
);

-- Create Export Logs table
-- Note: ON DELETE SET NULL on carousel_id ensures that if a carousel is deleted, 
-- the export log is retained so the user's export count is not reset/decremented.
CREATE TABLE export_logs (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    carousel_id UUID,
    exported_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_export_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_export_carousel FOREIGN KEY (carousel_id) REFERENCES carousels(id) ON DELETE SET NULL
);

-- Index mappings for optimized querying
CREATE INDEX idx_carousels_user ON carousels(user_id);
CREATE INDEX idx_slides_carousel ON slides(carousel_id);
CREATE INDEX idx_export_logs_user_date ON export_logs(user_id, exported_at);

-- Seed context users for E2E integration validations
-- User A (FREE): Monthly limit of 5 exports.
-- User B (FREE): Secondary user for multi-user isolation tests.
-- User C (PRO): Exempt from monthly export limits.
INSERT INTO users (id, email, tier) VALUES
('c1a85b9b-8d6e-44d7-a50d-d41982b6e147', 'user_a_free@example.com', 'FREE'),
('f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f', 'user_b_free@example.com', 'FREE'),
('d2b512ba-7711-4a11-b552-09f1d1982b70', 'user_c_pro@example.com', 'PRO');
```

---

### E. Frontend Package Dependency Configuration (`frontend/package.json`)

```json
{
  "name": "carouselfy-frontend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "lint": "eslint . --ext js,jsx --report-unused-disable-directives --max-warnings 0",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "axios": "^1.7.2",
    "lucide-react": "^0.395.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.38",
    "tailwindcss": "^3.4.4",
    "vite": "^5.3.1"
  }
}
```

---

### F. Frontend Vite Configuration (`frontend/vite.config.js`)

```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite bundler settings
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      // Local development reverse-proxy to prevent CORS issues
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
```

---

### G. Recommended Backend Implementations

#### I. Testing Database Reset Endpoint Controller (`backend/.../controller/TestController.java`)
This controller clears all data tables and re-seeds the exact context users. It allows tests to invoke `POST /api/test/reset` during setup.
```java
package com.example.carouselfy.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.CrossOrigin;

@RestController
@RequestMapping("/api/test")
@CrossOrigin(origins = "*")
@Slf4j
public class TestController {

    private final JdbcTemplate jdbcTemplate;

    public TestController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostMapping("/reset")
    public void resetDatabase() {
        log.info("Reset API triggered: Wiping tables and re-seeding default mock user contexts.");
        
        // Truncate tables cascadingly
        jdbcTemplate.execute("TRUNCATE TABLE export_logs CASCADE");
        jdbcTemplate.execute("TRUNCATE TABLE slides CASCADE");
        jdbcTemplate.execute("TRUNCATE TABLE carousels CASCADE");
        jdbcTemplate.execute("TRUNCATE TABLE users CASCADE");
        
        // Seed exact required UUID user contexts for E2E tests
        jdbcTemplate.execute(
            "INSERT INTO users (id, email, tier) VALUES " +
            "('c1a85b9b-8d6e-44d7-a50d-d41982b6e147', 'user_a_free@example.com', 'FREE'), " +
            "('f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f', 'user_b_free@example.com', 'FREE'), " +
            "('d2b512ba-7711-4a11-b552-09f1d1982b70', 'user_c_pro@example.com', 'PRO')"
        );
        log.info("Database reset completed successfully.");
    }
}
```

#### II. PDF Generator Utility Engine (`backend/.../util/PdfGenerator.java`)
Compiles horizontal slides containing metadata, titles, bodies, and footers into custom-sized vertical layout pages matching 4:5 ratios.
```java
package com.example.carouselfy.util;

import com.example.carouselfy.entity.Carousel;
import com.example.carouselfy.entity.Slide;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.awt.Color;

@Component
public class PdfGenerator {

    public byte[] generateCarouselPdf(Carousel carousel) {
        // LinkedIn/Instagram vertical 4:5 aspect ratio layout.
        // 432 points width by 540 points height.
        Rectangle pageSize = new Rectangle(432f, 540f);
        
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Document document = new Document(pageSize, 36f, 36f, 36f, 36f);
            PdfWriter.getInstance(document, baos);
            document.open();

            for (int i = 0; i < carousel.getSlides().size(); i++) {
                Slide slide = carousel.getSlides().get(i);
                
                if (i > 0) {
                    document.newPage();
                }

                Color bgColor = parseHexColor(slide.getBackgroundColor(), Color.WHITE);
                Color textColor = parseHexColor(slide.getTextColor(), Color.BLACK);

                // Build a full-page layout container cell
                Table table = new Table(1, 1);
                table.setBorderWidth(0);
                table.setWidth(100f);
                table.setPadding(24f);
                
                Cell cell = new Cell();
                cell.setBackgroundColor(bgColor);
                cell.setBorder(Rectangle.NO_BORDER);
                cell.setVerticalAlignment(Element.ALIGN_MIDDLE);

                // Font assets definition
                Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 22, Font.NORMAL, textColor);
                Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 15, Font.NORMAL, textColor);
                Font handleFont = FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 11, Font.NORMAL, textColor);

                // Add Title Paragraph
                if (slide.getTitle() != null && !slide.getTitle().isEmpty()) {
                    Paragraph titleParagraph = new Paragraph(slide.getTitle(), titleFont);
                    titleParagraph.setAlignment(Element.ALIGN_CENTER);
                    cell.add(titleParagraph);
                }

                // Spacers
                cell.add(new Paragraph(" "));

                // Add Body Content Paragraph
                if (slide.getContent() != null && !slide.getContent().isEmpty()) {
                    Paragraph contentParagraph = new Paragraph(slide.getContent(), bodyFont);
                    contentParagraph.setAlignment(Element.ALIGN_CENTER);
                    cell.add(contentParagraph);
                }

                // Spacers
                cell.add(new Paragraph(" "));

                // Add Brand Handle
                if (carousel.getBrandHandle() != null && !carousel.getBrandHandle().isEmpty()) {
                    Paragraph handleParagraph = new Paragraph(carousel.getBrandHandle(), handleFont);
                    handleParagraph.setAlignment(Element.ALIGN_CENTER);
                    cell.add(handleParagraph);
                }

                table.addCell(cell);
                document.add(table);
            }

            document.close();
            return baos.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Error compiling Carousel slides PDF structure: " + e.getMessage(), e);
        }
    }

    private Color parseHexColor(String hexColor, Color defaultColor) {
        if (hexColor == null || hexColor.isEmpty()) {
            return defaultColor;
        }
        try {
            return Color.decode(hexColor);
        } catch (NumberFormatException e) {
            return defaultColor;
        }
    }
}
```

#### III. Concurrency Safe Export Engine Implementation (`backend/.../service/ExportServiceImpl.java`)
Locks critical checking blocks by user ID to prevent race conditions from bypassing the 5 monthly exports cap during concurrent bursts.
```java
package com.example.carouselfy.service;

import com.example.carouselfy.entity.Carousel;
import com.example.carouselfy.entity.ExportLog;
import com.example.carouselfy.entity.User;
import com.example.carouselfy.exception.BusinessException;
import com.example.carouselfy.exception.ResourceNotFoundException;
import com.example.carouselfy.repository.CarouselRepository;
import com.example.carouselfy.repository.ExportLogRepository;
import com.example.carouselfy.repository.UserRepository;
import com.example.carouselfy.util.PdfGenerator;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
public class ExportServiceImpl implements ExportService {

    private final CarouselRepository carouselRepository;
    private final UserRepository userRepository;
    private final ExportLogRepository exportLogRepository;
    private final PdfGenerator pdfGenerator;

    // Direct object-based synchronized monitor keys mapped by userID to isolate concurrency controls.
    private final ConcurrentHashMap<UUID, Object> userLocks = new ConcurrentHashMap<>();

    public ExportServiceImpl(CarouselRepository carouselRepository, 
                             UserRepository userRepository, 
                             ExportLogRepository exportLogRepository, 
                             PdfGenerator pdfGenerator) {
        this.carouselRepository = carouselRepository;
        this.userRepository = userRepository;
        this.exportLogRepository = exportLogRepository;
        this.pdfGenerator = pdfGenerator;
    }

    @Override
    @Transactional
    public byte[] exportPdf(UUID carouselId, UUID userId) {
        log.info("PDF Export Request - CarouselID: '{}', UserID: '{}'", carouselId, userId);

        // Fetch user lock monitor object
        Object lock = userLocks.computeIfAbsent(userId, k -> new Object());
        synchronized (lock) {
            
            // 1. Fetch User Context details
            User user = userRepository.findById(userId)
                .orElseThrow(() -> {
                    log.error("Resource not found: User ID '{}' does not exist", userId);
                    return new ResourceNotFoundException("User not found");
                });

            // 2. Fetch Carousel draft details
            Carousel carousel = carouselRepository.findById(carouselId)
                .orElseThrow(() -> {
                    log.error("Resource not found: Carousel ID '{}' does not exist", carouselId);
                    return new ResourceNotFoundException("Carousel not found");
                });

            // 3. Ownership Validation: Block cross-user exports
            if (!carousel.getUser().getId().equals(userId)) {
                log.error("Authorization check failed: User '{}' does not own carousel '{}'", userId, carouselId);
                throw new BusinessException("You are not authorized to export this carousel.");
            }

            // 4. Content Validation: Block zero slide exports
            if (carousel.getSlides() == null || carousel.getSlides().isEmpty()) {
                log.error("Validation failed: Carousel '{}' has no slides.", carouselId);
                throw new BusinessException("Cannot export a empty carousel deck.");
            }

            // 5. Subscription check: Enforce FREE tier export limits
            if ("FREE".equalsIgnoreCase(user.getTier())) {
                OffsetDateTime startOfMonth = OffsetDateTime.now()
                    .withDayOfMonth(1)
                    .withHour(0)
                    .withMinute(0)
                    .withSecond(0)
                    .withNano(0);
                
                long count = exportLogRepository.countByUserIdAndExportedAtGreaterThanEqual(userId, startOfMonth);
                log.info("Limit validation: User '{}' count this month is '{}'", userId, count);
                
                if (count >= 5) {
                    log.error("Monetization cap enforced: FREE user '{}' hit the 5 downloads monthly limit.", userId);
                    throw new BusinessException("Monthly export limit reached (5/5). Upgrade to PRO for unlimited exports.");
                }
            }

            // 6. Record download audit log BEFORE pdf rendering to keep limits strictly updated
            ExportLog logEntry = ExportLog.builder()
                .user(user)
                .carousel(carousel)
                .build();
            exportLogRepository.save(logEntry);
            log.info("Successfully recorded export log for user '{}' on carousel '{}'", userId, carouselId);

            // 7. Compile and return compiled raw vertical PDF bytes
            return pdfGenerator.generateCarouselPdf(carousel);
        }
    }
}
```

---

### H. Recommended Frontend Implementations

#### I. Custom React Slide Canvas State Hook (`frontend/src/hooks/useCarouselEditor.js`)
Handles slides list insertion, removal, state field updates, pagination indexing, and vertical slide reordering.
```javascript
import { useState } from 'react';

export const useCarouselEditor = (initialUser, initialCarousel = null) => {
  const [userId] = useState(initialUser);
  const [carouselId, setCarouselId] = useState(initialCarousel?.id || null);
  const [title, setTitle] = useState(initialCarousel?.title || 'My First Carousel');
  const [brandHandle, setBrandHandle] = useState(initialCarousel?.brandHandle || '@jane_creator');
  const [slides, setSlides] = useState(initialCarousel?.slides || [
    {
      slideOrder: 0,
      title: 'Intro Slide Title',
      content: 'This is the body content of your first slide.',
      slideType: 'INTRO',
      backgroundColor: '#1e3a8a',
      textColor: '#ffffff'
    }
  ]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  const addSlide = (slideType = 'CONTENT') => {
    const newSlide = {
      slideOrder: slides.length,
      title: 'New Slide Title',
      content: 'Double-click to edit body text...',
      slideType,
      backgroundColor: '#ffffff',
      textColor: '#000000',
    };
    setSlides([...slides, newSlide]);
    setCurrentSlideIndex(slides.length);
  };

  const removeSlide = (index) => {
    if (slides.length <= 1) return;
    const filtered = slides.filter((_, idx) => idx !== index);
    const updated = filtered.map((slide, idx) => ({
      ...slide,
      slideOrder: idx
    }));
    setSlides(updated);
    setCurrentSlideIndex(Math.max(0, index - 1));
  };

  const updateSlideField = (index, field, value) => {
    const updated = slides.map((slide, idx) => {
      if (idx === index) {
        return { ...slide, [field]: value };
      }
      return slide;
    });
    setSlides(updated);
  };

  const moveSlide = (index, direction) => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === slides.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const updatedSlides = [...slides];
    const temp = updatedSlides[index];
    updatedSlides[index] = updatedSlides[targetIndex];
    updatedSlides[targetIndex] = temp;

    const mapped = updatedSlides.map((slide, idx) => ({
      ...slide,
      slideOrder: idx
    }));
    
    setSlides(mapped);
    setCurrentSlideIndex(targetIndex);
  };

  return {
    userId,
    carouselId,
    setCarouselId,
    title,
    setTitle,
    brandHandle,
    setBrandHandle,
    slides,
    setSlides,
    currentSlideIndex,
    setCurrentSlideIndex,
    addSlide,
    removeSlide,
    updateSlideField,
    moveSlide
  };
};
```

#### II. API Client Binding layer (`frontend/src/services/carouselService.js`)
De-couples REST fetches and PDF binary response type blobs downloads from the visual interface elements.
```javascript
import api from './api';

export const carouselService = {
  // Save or Update Carousel Draft
  saveCarousel: async (carouselData) => {
    if (carouselData.id) {
      const response = await api.put(`/carousels/${carouselData.id}`, carouselData);
      return response.data;
    } else {
      const response = await api.post('/carousels', carouselData);
      return response.data;
    }
  },

  // Retrieve user saved drafts list
  getCarouselsByUser: async (userId) => {
    const response = await api.get(`/carousels/user/${userId}`);
    return response.data;
  },

  // Retrieve single draft details
  getCarouselById: async (id) => {
    const response = await api.get(`/carousels/${id}`);
    return response.data;
  },

  // Delete saved draft
  deleteCarousel: async (id) => {
    await api.delete(`/carousels/${id}`);
  },

  // Retrieve exported PDF raw binary content
  exportPdfBinary: async (carouselId, userId) => {
    const response = await api.get(`/exports/pdf/${carouselId}`, {
      params: { userId },
      responseType: 'blob', // Ensures Axios treats content as standard PDF binary stream Blob
    });
    return response.data;
  }
};
```

---

### I. Layout Rationale and Design Recommendations

1. **Strict Layered Separation (Backend)**: Keeping Controllers thin (REST boundaries only), putting business logic in Service layers, and leaving SQL execution to JPA repositories simplifies debugging.
2. **Explicit Global Exceptions (`@ControllerAdvice`)**: Simplifies development. By mapping Custom Exceptions directly to HTTP status code mappings (`BusinessException` -> `400 Bad Request`, `ResourceNotFoundException` -> `404 Not Found`), client applications receive descriptive JSON payloads detailing precisely why a validation failed.
3. **Verbose Log Tracing**: Explicitly logging service method parameters (`log.info()`) and complete stack traces (`log.error()`) ensures quick local diagnostics in terminal screens.
4. **Proxy configurations (`vite.config.js`)**: Configures reverse-proxy routes `/api` to standard backend port 8080 during local developer executions, eliminating local development CORS errors.
5. **PDF Log Audit Retention**: Using `ON DELETE SET NULL` mapping relationships inside databases guarantees that historical export audit log counts are retained when users delete visual drafts, preventing free-tier boundary circumvention.

---

## 5. Verification Method

To verify the setup, run the following steps on a system configured with Python 3.8+ and Java 17+:

1. **Database Script Verification**:
   Verify that `schema.sql` compiles successfully in PostgreSQL:
   ```bash
   psql -U postgres -d money_maker_poc -f backend/src/main/resources/schema.sql
   ```
   Confirm that the default users are correctly inserted:
   ```sql
   SELECT * FROM users;
   ```

2. **Compilation**:
   Run Maven package compiler under `backend/`:
   ```bash
   mvn clean compile
   ```
   Confirm zero compilation errors.

3. **E2E Integration Validation**:
   Start the Spring Boot backend on port 8080. Then execute the test suite from the root workspace directory:
   ```powershell
   python tests/run_tests.py
   ```
   Confirm that all 28 E2E test cases pass successfully.
