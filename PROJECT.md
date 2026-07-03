# Project: Carouselfy - LinkedIn/Instagram PDF Carousel Generator PoC

## Architecture
Carouselfy is a trending micro-SaaS concept targeting content creators. It allows creators to visually design and compile slide decks into standard vertical PDF formats optimized for LinkedIn and Instagram swipeable carousel posts.

- **Frontend (React)**:
  - Single-page application bootstrapped with Vite.
  - Visual editor canvas (`CarouselEditor.jsx`) for slide manipulation, layout updating, color picking, and PDF compilation triggers.
  - Dedicated preview component (`SlidePreview.jsx`) styled for a vertical aspect ratio of 4:5.
  - Visual state state encapsulation inside `useCarouselEditor.js`.
  - Strict network layer separation via custom Axios client (`api.js`) and API service bindings (`carouselService.js`).
- **Backend (Spring Boot)**:
  - Strict layered structure: Controllers handle HTTP bindings; Services execute transactional business processes; JPA Repositories run database operations.
  - PDF compilation engine using OpenPDF (`PdfGenerator.java`) generating custom size portrait layout PDFs.
  - Core validation middleware check: Caps free-tier user accounts to 5 monthly exports, logging exceptions via global `@ControllerAdvice` error mapping handlers.
- **Database (PostgreSQL)**:
  - Tables track users, saved carousel metadata, associated slide sequences, and download log audits to enforce limit restrictions.
  - Seeds a default mock user (`c1a85b9b-8d6e-44d7-a50d-d41982b6e147`) on the FREE tier to test monetization limit boundaries.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|---|---|---|---|
| 1 | Research & Idea Selection | Choose a trending concept, map directory architecture layouts, and establish interface boundaries | None | DONE |
| 2 | E2E Test Suite Creation | Design and build the opaque-box test framework (Tiers 1-4) and publish `TEST_READY.md` | M1 | DONE |
| 3 | Project Implementation & Delivery | Develop backend services, database seed scripts, React frontend, verify E2E integration, and perform adversarial coverage hardening | M1, M2 | IN_PROGRESS |

## Interface Contracts
- **Base Backend Endpoints**: `http://localhost:8080/api`
- **CORS Configuration**: Open access origins (`*`)

### REST Operations
1. **Sync Carousel Drafts**:
   - **Endpoint**: `POST /api/carousels` (or `PUT /api/carousels/{id}` for existing entities)
   - **Payload**: `CarouselRequestDto`
     ```json
     {
       "userId": "c1a85b9b-8d6e-44d7-a50d-d41982b6e147",
       "title": "My LinkedIn Carousel",
       "brandHandle": "@jane_creator",
       "slides": [
         {
           "slideOrder": 0,
           "title": "Intro Slide",
           "content": "Slide content here...",
           "slideType": "INTRO",
           "backgroundColor": "#1e3a8a",
           "textColor": "#ffffff"
         }
       ]
     }
     ```
   - **Response**: `CarouselResponseDto` (HTTP Status 201 Created or 200 OK)

2. **Retrieve Carousels List**:
   - **Endpoint**: `GET /api/carousels/user/{userId}`
   - **Response**: List of `CarouselResponseDto` (HTTP Status 200 OK)

3. **Retrieve Single Carousel Deck**:
   - **Endpoint**: `GET /api/carousels/{id}`
   - **Response**: `CarouselResponseDto` (HTTP Status 200 OK)

4. **Delete Carousel Deck**:
   - **Endpoint**: `DELETE /api/carousels/{id}`
   - **Response**: HTTP Status 204 No Content

5. **Export PDF Binary**:
   - **Endpoint**: `GET /api/exports/pdf/{carouselId}?userId={userId}`
   - **Response**: PDF binary file download stream (Content-Type: `application/pdf`).
   - **Usage Validation rules**: If user tier is `FREE` and active count is >= 5, triggers a `400 Bad Request` custom JSON error mapping.

## Code Layout
The workspace directories will be organized as follows:

```
C:\Users\hy180\Desktop\money_maker_poc\
├── backend/
│   ├── src/main/java/com/example/carouselfy/
│   │   ├── entity/           # User, Carousel, Slide, ExportLog
│   │   ├── repository/       # JPA Repository interfaces
│   │   ├── dto/              # SlideDto, CarouselRequestDto, CarouselResponseDto, ErrorResponseDto
│   │   ├── exception/        # BusinessException, ResourceNotFoundException, GlobalExceptionHandler
│   │   ├── util/             # PdfGenerator
│   │   ├── service/          # CarouselService, ExportService
│   │   └── controller/       # CarouselController, ExportController
│   ├── src/main/resources/
│   │   ├── application.properties # PostgreSQL configurations
│   │   └── schema.sql        # Database initialization & default user seed SQL scripts
│   └── pom.xml               # Maven configuration with Spring Boot and OpenPDF dependencies
└── frontend/
    ├── src/
    │   ├── components/       # SlidePreview.jsx
    │   ├── pages/            # CarouselEditor.jsx
    │   ├── services/         # api.js, carouselService.js
    │   └── hooks/            # useCarouselEditor.js
    ├── package.json          # React package dependencies (Axios, Tailwind elements)
    └── vite.config.js        # Vite configurations
```
