# BRIEFING — 2026-07-02T18:05:00Z

## Mission
Explore and propose the project setup structure, backend (Spring Boot) and frontend (React) files, dependencies, PostgreSQL schema with seeds, and layout for the Carousel Generator application.

## 🔒 My Identity
- Archetype: explorer
- Roles: Read-only investigation, synthesis
- Working directory: C:\Users\hy180\Desktop\money_maker_poc\.agents\teamwork_preview_explorer_m1_2
- Original parent: 88ac112f-d97b-449a-ac29-0662cf87481e
- Milestone: Milestone 1: Project Setup

## 🔒 Key Constraints
- Read-only investigation — do NOT implement or modify project code directly.
- Proposed backend must be Spring Boot with PostgreSQL and OpenPDF, frontend must be React.
- Database must support three context users: User A (FREE), User B (FREE), User C (PRO).
- Output must be written to handoff.md in the working directory.

## Current Parent
- Conversation ID: 88ac112f-d97b-449a-ac29-0662cf87481e
- Updated: yes

## Investigation State
- **Explored paths**:
  - `C:\Users\hy180\Desktop\money_maker_poc\PROJECT.md`
  - `C:\Users\hy180\Desktop\money_maker_poc\tests\test_carousel.py`
  - `C:\Users\hy180\Desktop\money_maker_poc\tests\run_tests.py`
  - `C:\Users\hy180\Desktop\money_maker_poc\TEST_INFRA.md`
  - `C:\Users\hy180\Desktop\money_maker_poc\TEST_READY.md`
- **Key findings**:
  - Exact target URLs and payload parameters for `CarouselRequestDto`.
  - Specific limits enforcement (5 exports for FREE, unlimited for PRO).
  - Deletion constraint to retain monthly limit.
  - Concurrency safety requirement.
  - Front-end layout requirements.
- **Unexplored areas**:
  - None.

## Key Decisions Made
- Recommended Spring Boot `3.2.5` + Java 17 for backend.
- Recommended OpenPDF `1.3.30` with custom Rectangle page sizing (1080x1350 for portrait aspect ratio).
- Configured PostgreSQL connection parameters.
- Designed schema with cascading restrictions (`ON DELETE SET NULL` on export logs) to retain limits.
- Designed Vite configs with proxy to prevent CORS issues.

## Artifact Index
- C:\Users\hy180\Desktop\money_maker_poc\.agents\teamwork_preview_explorer_m1_2\handoff.md — Proposal and investigation results (handoff report)
