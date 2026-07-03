# Scope: Implementation Track

## Architecture
- Backend: Spring Boot + PostgreSQL + OpenPDF + Lombok. Runs on port 8080.
- Frontend: React + Vite + Tailwind.
- Database: PostgreSQL tracking users, carousels, slides, and export_logs.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|---|---|---|---|
| 1 | Project Setup | Scaffolding backend structure, pom.xml, properties, schema.sql, and frontend package.json/configs | None | DONE |
| 2 | Backend Code | Implement Entities, Repositories, DTOs, Exception Handlers, PdfGenerator, Services, and REST Controllers | M1 | PLANNED |
| 3 | Frontend Code | Implement SlidePreview, CarouselEditor, custom Axios client, carouselService, and state hooks | M1 | PLANNED |
| 4 | E2E Verification | Run E2E tests (Tiers 1-4) and debug/fix any issues until 100% pass | M2, M3 | PLANNED |
| 5 | Coverage Hardening | Run Challenger-led adversarial testing (Tier 5) to audit coverage and close any gaps | M4 | PLANNED |

## Interface Contracts
- See PROJECT.md for details of REST endpoints.
- Integration dependencies:
  - Base URL: http://localhost:8080/api
  - Seed users:
    - User A (FREE): c1a85b9b-8d6e-44d7-a50d-d41982b6e147
    - User B (FREE): f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f
    - User C (PRO): d2b512ba-7711-4a11-b552-09f1d1982b70
  - DB reset endpoint: `POST /api/test/reset`
  - Empty carousel deck validation: return 400 Bad Request with message "Cannot export a empty carousel deck."
