# Handoff Report - Explorer 2 (Milestone 1: Project Setup)

## 1. Observation

We directly observed the following configuration, contract, and test suite details from the workspace files:

- **Source Files & Locations**:
  - `C:\Users\hy180\Desktop\money_maker_poc\PROJECT.md` outlines the base endpoints, code layouts, and system structure:
    - Base URL: `http://localhost:8080/api`
    - Core Validation: "Caps free-tier user accounts to 5 monthly exports, logging exceptions via global `@ControllerAdvice` error mapping handlers."
    - Database seed target user UUID: `c1a85b9b-8d6e-44d7-a50d-d41982b6e147` (FREE tier).
    - OpenPDF dependency required for rendering vertical PDFs.
  - `C:\Users\hy180\Desktop\money_maker_poc\tests\test_carousel.py` contains the 28 E2E test cases:
    - User A (FREE): `"c1a85b9b-8d6e-44d7-a50d-d41982b6e147"` (monthly limit of 5 exports).
    - User B (FREE, secondary): `"f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f"` (monthly limit of 5 exports).
    - User C (PRO): `"d2b512ba-7711-4a11-b552-09f1d1982b70"` (exempt from limits).
    - Reset API Hook is triggered in `setUp` and `setUpClass` via `POST http://localhost:8080/api/test/reset`.
    - Limit Enforcement message: `"Monthly export limit reached (5/5). Upgrade to PRO for unlimited exports."`
    - Empty carousel export validation message: `"Cannot export a empty carousel deck."`
    - Cross-user unauthorized export message: `"You are not authorized to export this carousel."`
    - Concurrency test: Fires 6 concurrent requests in parallel and expects exactly 5 to succeed (200 OK) and 1 to fail (400 Bad Request).
    - Lifecycle test deletes carousels but asserts limit quota is preserved: `test_t3_deletion_retains_limits`.

## 2. Logic Chain

Based on these observations, we formulate our project design and configurations as follows:

1. **Spring Boot Project Setup (`pom.xml`)**:
   - The user requires standard web endpoints, database persistence, and Lombok. Thus, we configure Spring Boot `3.2.5` (parent) using Java 17 properties.
   - We pull in `spring-boot-starter-web`, `spring-boot-starter-data-jpa`, and `postgresql` for standard layered architecture and DB storage.
   - We pull in `openpdf` version `1.3.30` specifically to handle the custom portrait aspect ratio PDF compilation.
   
2. **Database Connection (`application.properties`)**:
   - Local PostgreSQL instance runs on standard port `5432` with a database named `carouselfy`.
   - The server port must be set to `8080` and context path must be `/api` to align with the E2E test suite base URL (`http://localhost:8080/api`).
   - Database schema creation will be driven exclusively by `schema.sql` rather than JPA Hibernate auto-generation (`spring.jpa.hibernate.ddl-auto=none` and `spring.sql.init.mode=always`) to guarantee consistent schema state.

3. **Schema & Seeds (`schema.sql`)**:
   - We drop existing tables (`export_logs`, `slides`, `carousels`, `users`) with `CASCADE` to clear state cleanly.
   - We model relationship mappings such that slides and carousels cascade-delete on removal, but `export_logs` set `carousel_id` to `NULL` (`ON DELETE SET NULL`) while keeping the log record. This satisfies the requirement that deleting a carousel must not reset or reduce a user's monthly export quota.
   - Default user records matching the test suite UUIDs for User A, User B, and User C must be seeded at startup.

4. **Frontend Architecture**:
   - Standard Vite + React configuration with Axios for network calls and Tailwind CSS for the user interface.
   - Setup a Vite development server proxy forwarding `/api` calls to the Spring Boot backend (`http://localhost:8080`), solving CORS concerns natively.

## 3. Caveats

- **No Live DB Verification**: We assume a local PostgreSQL database `carouselfy` exists on port `5432` with standard user credentials `postgres/postgres`. In production, these should be environment variables.
- **Monthly Limit Calculation**: The limit checking query must calculate exports in the current calendar month. We assume local server time is synchronized with the client.
- **PDF Fonts**: OpenPDF relies on standard font availability. Emojis and unicode character renderings require default OpenPDF fallbacks (e.g., standard Sans Serif font families) or embedding TTF files.

## 4. Conclusion

Below are the complete, detailed proposals for the project setup.

### A. Proposed Directory Structures

#### Backend Layout (Spring Boot)
```
backend/
├── src/main/java/com/example/carouselfy/
│   ├── entity/
│   │   ├── User.java
│   │   ├── Carousel.java
│   │   ├── Slide.java
│   │   └── ExportLog.java
│   ├── repository/
│   │   ├── UserRepository.java
│   │   ├── CarouselRepository.java
│   │   ├── SlideRepository.java
│   │   └── ExportLogRepository.java
│   ├── dto/
│   │   ├── SlideDto.java
│   │   ├── CarouselRequestDto.java
│   │   ├── CarouselResponseDto.java
│   │   └── ErrorResponseDto.java
│   ├── exception/
│   │   ├── BusinessException.java
│   │   ├── ResourceNotFoundException.java
│   │   └── GlobalExceptionHandler.java
│   ├── util/
│   │   └── PdfGenerator.java
│   ├── service/
│   │   ├── CarouselService.java
│   │   └── ExportService.java
│   └── controller/
│       ├── CarouselController.java
│       ├── ExportController.java
│       └── TestController.java
├── src/main/resources/
│   ├── application.properties
│   └── schema.sql
└── pom.xml
```

#### Frontend Layout (React)
```
frontend/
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
│   ├── main.jsx
│   ├── index.css
│   └── App.jsx
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

---

### B. Backend Configurations

#### 1. Proposed `pom.xml`
```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>
    
    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.2.5</version>
        <relativePath/> <!-- lookup parent from repository -->
    </parent>
    
    <groupId>com.example</groupId>
    <artifactId>carouselfy</artifactId>
    <version>0.0.1-SNAPSHOT</version>
    <name>carouselfy</name>
    <description>LinkedIn/Instagram PDF Carousel Generator PoC</description>
    
    <properties>
        <java.version>17</java.version>
        <openpdf.version>1.3.30</openpdf.version>
    </properties>
    
    <dependencies>
        <!-- Spring Boot Starter Web for REST Endpoints -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- Spring Boot Starter Data JPA for Database Persistence -->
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

        <!-- OpenPDF for PDF Generation -->
        <dependency>
            <groupId>com.github.librepdf</groupId>
            <artifactId>openpdf</artifactId>
            <version>${openpdf.version}</version>
        </dependency>

        <!-- Project Lombok for boilerplate reduction -->
        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <optional>true</optional>
        </dependency>

        <!-- Spring Boot Starter Test for unit and integration testing -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <!-- Spring Boot Maven Plugin for packaging -->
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

#### 2. Proposed `application.properties`
```properties
# Server Configuration
server.port=8080
server.servlet.context-path=/api

# PostgreSQL Database Configurations
spring.datasource.url=jdbc:postgresql://localhost:5432/carouselfy
spring.datasource.username=postgres
spring.datasource.password=postgres
spring.datasource.driver-class-name=org.postgresql.Driver

# JPA / Hibernate Configurations
spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect
spring.jpa.hibernate.ddl-auto=none
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.format_sql=true

# Enable schema.sql database initialization on startup
spring.sql.init.mode=always
spring.sql.init.schema-locations=classpath:schema.sql
```

#### 3. Proposed `schema.sql`
```sql
-- Drop existing tables to establish a clean state
DROP TABLE IF EXISTS export_logs CASCADE;
DROP TABLE IF EXISTS slides CASCADE;
DROP TABLE IF EXISTS carousels CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Create users table
CREATE TABLE users (
    id UUID PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    tier VARCHAR(20) NOT NULL DEFAULT 'FREE' CHECK (tier IN ('FREE', 'PRO'))
);

-- Create carousels table
CREATE TABLE carousels (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    brand_handle VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Create slides table
CREATE TABLE slides (
    id UUID PRIMARY KEY,
    carousel_id UUID NOT NULL REFERENCES carousels(id) ON DELETE CASCADE,
    slide_order INT NOT NULL,
    title VARCHAR(255),
    content TEXT,
    slide_type VARCHAR(20) NOT NULL CHECK (slide_type IN ('INTRO', 'CONTENT', 'OUTRO')),
    background_color VARCHAR(7) DEFAULT '#ffffff',
    text_color VARCHAR(7) DEFAULT '#000000',
    CONSTRAINT unique_carousel_slide_order UNIQUE (carousel_id, slide_order)
);

-- Create export_logs table
-- carousel_id references ON DELETE SET NULL to preserve monthly limits if drafts are deleted.
CREATE TABLE export_logs (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    carousel_id UUID REFERENCES carousels(id) ON DELETE SET NULL,
    exported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Seed the context users required for the E2E integration test suite
INSERT INTO users (id, name, email, tier) VALUES
('c1a85b9b-8d6e-44d7-a50d-d41982b6e147', 'User A (FREE)', 'user_a_free@example.com', 'FREE'),
('f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f', 'User B (FREE)', 'user_b_free@example.com', 'FREE'),
('d2b512ba-7711-4a11-b552-09f1d1982b70', 'User C (PRO)', 'user_c_pro@example.com', 'PRO');
```

---

### C. Frontend Configurations

#### 1. Proposed `package.json`
```json
{
  "name": "carouselfy-frontend",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "lint": "eslint . --ext js,jsx --report-unused-disable-directives --max-warnings 0",
    "preview": "vite preview"
  },
  "dependencies": {
    "axios": "^1.6.8",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "lucide-react": "^0.379.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.38",
    "tailwindcss": "^3.4.3",
    "vite": "^5.2.11"
  }
}
```

#### 2. Proposed `vite.config.js`
```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite configuration with API Proxying to avoid CORS errors in local development
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false
      }
    }
  }
})
```

#### 3. Proposed `tailwind.config.js`
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      aspectRatio: {
        '4/5': '4 / 5',
      }
    },
  },
  plugins: [],
}
```

#### 4. Proposed `postcss.config.js`
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

#### 5. Proposed Axios Client Configuration (`src/services/api.js`)
```javascript
import axios from 'axios';

// Dedicated axios client for Carouselfy API
// Using '/api' base since Vite's proxy automatically routes it to http://localhost:8080/api
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Global error response handler for unified debugging in UI components
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error details:', {
      url: error.config?.url,
      status: error.response?.status,
      data: error.response?.data,
    });
    return Promise.reject(error);
  }
);

export default api;
```

#### 6. Proposed API Service Bindings (`src/services/carouselService.js`)
```javascript
import api from './api';

export const carouselService = {
  // Sync (Create) Carousel Draft
  createCarousel: async (carouselData) => {
    const response = await api.post('/carousels', carouselData);
    return response.data;
  },

  // Sync (Update) Carousel Draft
  updateCarousel: async (id, carouselData) => {
    const response = await api.put(`/carousels/${id}`, carouselData);
    return response.data;
  },

  // Retrieve Carousels for a given User ID
  getCarouselsByUser: async (userId) => {
    const response = await api.get(`/carousels/user/${userId}`);
    return response.data;
  },

  // Retrieve Single Carousel Deck
  getCarouselById: async (id) => {
    const response = await api.get(`/carousels/${id}`);
    return response.data;
  },

  // Delete Carousel Draft
  deleteCarousel: async (id) => {
    const response = await api.delete(`/carousels/${id}`);
    return response;
  },

  // Get PDF Export Download URL (returns URL to be opened or fetched)
  getPdfExportUrl: (carouselId, userId) => {
    return `/api/exports/pdf/${carouselId}?userId=${userId}`;
  },

  // Export PDF binary download trigger
  exportPdfBinary: async (carouselId, userId) => {
    const response = await api.get(`/exports/pdf/${carouselId}`, {
      params: { userId },
      responseType: 'blob', // Crucial to process standard PDF binary payload
    });
    return response.data;
  }
};
```

---

### D. Rationale and Recommendations

1. **JPA Hibernate auto-generation vs Schema.sql**:
   By relying purely on `schema.sql` via `ddl-auto=none`, we avoid discrepancies between JPA Entity properties and database state. It guarantees that our E2E tests have exact, repeatable tables on startup.
2. **Cascading Limits Retention on Delete**:
   Setting `carousel_id` references in `export_logs` to `ON DELETE SET NULL` is a critical architecture choice. If we set it to `ON DELETE CASCADE`, deleting a carousel would wipe out the user's export logs, effectively resetting their limits. Keeping the log entries intact prevents users from resetting their free usage quota.
3. **OpenPDF Custom Slide Canvas Aspect Ratio (4:5)**:
   For LinkedIn and Instagram carousels, a vertical portrait layout of 4:5 is ideal.
   In PDF points, a custom Rectangle of `1080pt` width and `1350pt` height aligns perfectly with the standard screen resolution and coordinates.
4. **Proxy Pattern over Direct CORS**:
   Configuring Vite proxy prevents localhost cross-origin requests issues when running front-end and back-end on different ports, ensuring smooth developer experience.
5. **Strict Separated Network State Layer**:
   Encapsulating API queries inside `carouselService.js` and React state management inside `useCarouselEditor.js` is essential for clean code. It allows testing and mocking components in isolation without breaking UI logic.

## 5. Verification Method

To verify these setup configurations:
1. Initialize the PostgreSQL database on your local host:
   - Connect to PostgreSQL (`psql` or PGAdmin).
   - Create a database called `carouselfy`.
2. Place the backend source code in the `backend/` directory and build using Maven:
   ```bash
   mvn clean compile
   ```
3. Run the Spring Boot application:
   ```bash
   mvn spring-boot:run
   ```
4. Verify server is listening on port `8080` by checking the context path and users table. A simple check can be done using the test runner (which acts as the E2E verification test script):
   ```powershell
   python tests/run_tests.py
   ```
5. If the backend is running, the runner will execute the E2E test suite. Invalidation occurs if any CRUD or export endpoint returns code mismatches (e.g., if a FREE user is allowed 6 exports, or if User B can modify User A's decks).
