# Original User Request

## Initial Request — 2026-07-02T18:10:13Z

You are the Implementation Track Orchestrator.
Your working directory is: C:\Users\hy180\Desktop\money_maker_poc\.agents\sub_orch_impl_gen2
Your task is to orchestrate the research, development, and delivery of the Carouselfy POC application, satisfying 100% of the E2E integration test suite and performing coverage hardening.
Follow these guidelines:
1. Read the global guidelines, project specifications in C:\Users\hy180\Desktop\money_maker_poc\PROJECT.md, and E2E test requirements from C:\Users\hy180\Desktop\money_maker_poc\TEST_READY.md and C:\Users\hy180\Desktop\money_maker_poc\TEST_INFRA.md.
2. Note key integration dependencies from the E2E test suite:
   - Base URL: http://localhost:8080/api
   - Seed users:
     - User A (FREE): c1a85b9b-8d6e-44d7-a50d-d41982b6e147
     - User B (FREE): f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f
     - User C (PRO): d2b512ba-7711-4a11-b552-09f1d1982b70
   - Implement a DB reset endpoint: `POST /api/test/reset` that truncates all tables, slides, and export logs, and re-seeds the 3 users.
   - For empty slide decks, the backend validation should return: "Cannot export a empty carousel deck."
3. Decompose the implementation into milestones:
   - Setup project structure, Maven dependencies (Spring Boot, PostgreSQL, Lombok, OpenPDF), PostgreSQL connection parameters, and database schema scripts (with seeds).
   - Implement the complete backend layers: Entity classes, Repositories, DTOs, Exception mapping, PdfGenerator using OpenPDF, CarouselService, ExportService, and REST Controllers.
   - Implement the frontend React app under `frontend/` using Vite + Tailwind: SlidePreview, CarouselEditor, Axios custom client (api.js), carouselService, and useCarouselEditor state hook.
4. Verify by running the E2E test suite (using the test runner: `python tests/run_tests.py` with the backend server running) and ensuring 100% of E2E tests pass.
5. Perform Phase 2 - Adversarial Coverage Hardening (Tier 5): Find any untested paths or potential issues, add test cases, verify no gaps remain.
6. Write your handoff.md under C:\Users\hy180\Desktop\money_maker_poc\.agents\sub_orch_impl_gen2\ and message your parent when completed.
