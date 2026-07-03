# BRIEFING — 2026-07-02T23:33:30+05:30

## Mission
Propose the detailed project structure, files, dependencies, database schema (including seeds for the three context users: User A FREE, User B FREE, User C PRO), and layout for both backend (Spring Boot) and frontend (React).

## 🔒 My Identity
- Archetype: Explorer
- Roles: Explorer 1
- Working directory: C:\Users\hy180\Desktop\money_maker_poc\.agents\teamwork_preview_explorer_m1_1
- Original parent: 88ac112f-d97b-449a-ac29-0662cf87481e
- Milestone: Milestone 1: Project Setup

## 🔒 Key Constraints
- Read-only investigation — do NOT implement
- Operating in CODE_ONLY network mode (no external internet/HTTP requests)
- Write only to our own folder (C:\Users\hy180\Desktop\money_maker_poc\.agents\teamwork_preview_explorer_m1_1)
- Do not modify or create any implementation or project source code files directly

## Current Parent
- Conversation ID: 88ac112f-d97b-449a-ac29-0662cf87481e
- Updated: 2026-07-02T23:33:30+05:30

## Investigation State
- **Explored paths**:
  - `C:\Users\hy180\Desktop\money_maker_poc\PROJECT.md` - Technical specification and API contract details.
  - `C:\Users\hy180\Desktop\money_maker_poc\tests\test_carousel.py` - E2E integration test suite, assertions, limit validation boundaries.
  - `C:\Users\hy180\Desktop\money_maker_poc\tests\run_tests.py` - Python test discoverer and runner syntax gate.
  - `C:\Users\hy180\Desktop\money_maker_poc\TEST_READY.md` & `TEST_INFRA.md` - Verification constraints and test counts.
- **Key findings**:
  - Explicit seed user UUIDs mapping to tier rules: FREE User A (`c1a85b9b-8d6e-44d7-a50d-d41982b6e147`), FREE User B (`f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f`), PRO User C (`d2b512ba-7711-4a11-b552-09f1d1982b70`).
  - Slide pagination layout ratio: 4:5 custom vertical PDF.
  - Database schema: `users`, `carousels`, `slides`, `export_logs`. Crucial cascading constraint is setting `carousel_id` to NULL on carousel deletion in `export_logs` table to prevent quota reset bypass.
  - Concurrency checks must utilize userId synchronizations to defeat concurrent quota race conditions.
- **Unexplored areas**: None. Project exploration and layout design complete.

## Key Decisions Made
- Use Spring Boot version 3.3.0 and OpenPDF version 1.3.30.
- Layout vertical PDF compilation as 432f x 540f layout rectangle.
- Implement thread-safe synchronization using Map-based Reentrant/Synchronized blocks keyed by user UUID in `ExportServiceImpl`.
- Design a proxy config path in `vite.config.js` for seamless frontend/backend local mock execution.
- Proposed a dedicated `TestController` to handle the `POST /api/test/reset` integration hook required by tests.

## Artifact Index
- C:\Users\hy180\Desktop\money_maker_poc\.agents\teamwork_preview_explorer_m1_1\ORIGINAL_REQUEST.md — Original request instructions
- C:\Users\hy180\Desktop\money_maker_poc\.agents\teamwork_preview_explorer_m1_1\BRIEFING.md — Current status and constraints index
- C:\Users\hy180\Desktop\money_maker_poc\.agents\teamwork_preview_explorer_m1_1\progress.md — Progress tracker file
- C:\Users\hy180\Desktop\money_maker_poc\.agents\teamwork_preview_explorer_m1_1\handoff.md — Detailed, comprehensive project layout, schema script, and source recommendations report
