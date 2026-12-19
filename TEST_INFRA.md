# Test Infrastructure - E2E Testing Framework

This document outlines the testing architecture, environment specifications, test case inventory, and execution guide for the Carouselfy PoC End-to-End (E2E) integration test suite.

---

## 1. Architecture Overview

The E2E test suite operates as an opaque-box validator written in Python, leveraging the standard `unittest` library and HTTP request bindings (`requests`). It communicates with the system solely via HTTP REST calls targeting `http://localhost:8080/api` without requiring access to direct DB hooks or internal server packages.

```
+---------------------------+              HTTP REST              +-------------------------------+
|   Python E2E Test Suite   |  ================================>  |      Spring Boot Backend      |
|  (unittest & requests)    |  <================================  |  (Controllers, Services, JPA) |
+---------------------------+             JSON / PDF              +-------------------------------+
```

### Key Highlights
- **Layer Decoupling**: Validates REST contracts without tight coupling to database transactions.
- **Double Gatekeeper Runner**:
  - Compiles test directories to detect syntax errors first, exiting with `1` if invalid.
  - Queries server availability before running E2E tests, exiting with `0` gracefully if the server is offline to keep pipeline builds green.
- **Stateful Safe Test Cases**: Integrated reset API hook (POST `/api/test/reset`, active only under `dev` or `test` Spring profiles) called in `setUp` and `setUpClass` to ensure complete test isolation, preventing state leakage and execution order dependencies.
- **Seeded User Contexts**: Recognizes and validates behaviors across three distinct seeded user contexts: User A (FREE), User B (FREE, secondary), and User C (PRO).

---

## 2. Environment Setup

### Prerequisites
- Python 3.8 or higher.
- `pip` package manager.

### Dependency Installation
To install the necessary HTTP client libraries:
```powershell
pip install requests
```

---

## 3. Directory Layout

The testing files are located under the `tests/` workspace subdirectory:
```
carouselfy/
├── tests/
│   ├── run_tests.py       # Syntax validator, reachability gate, and suite runner
│   └── test_carousel.py   # Complete E2E test suite covering Tiers 1-4
└── TEST_INFRA.md          # This documentation file
```

---

## 4. Test Case Catalog

The test suite covers a total of **28 test cases** divided across 4 tiers:

### Tier 1: Feature Coverage (Positive success paths)
- **Carousel Draft Management (CRUD)**:
  1. `test_t1_create_carousel_success`: Verify creating a valid carousel draft returns 201 Created and response DTO.
  2. `test_t1_get_carousel_by_id_success`: Verify fetching a single carousel deck returns details and 200 OK.
  3. `test_t1_get_carousels_by_user_id_success`: Verify fetching all carousels for user ID returns list (200 OK).
  4. `test_t1_update_carousel_success`: Verify updating a carousel draft saves and syncs details and slides list (200 OK).
  5. `test_t1_delete_carousel_success`: Verify deleting a carousel draft returns 204 No Content.
- **PDF Export and Limit Enforcement**:
  6. `test_t1_export_pdf_success`: Verify exporting a valid carousel returns 200 OK and PDF binary payload.
  7. `test_t1_export_pdf_headers_success`: Verify returned headers contains proper file naming attachment format.
  8. `test_t1_export_pdf_multiple_slide_types`: Verify multi-slide decks with INTRO, CONTENT, and OUTRO slides compile.
  9. `test_t1_export_pdf_utf8_unicode`: Verify PDF compilation supports Unicode (UTF-8) text inputs.
  10. `test_t1_export_pdf_custom_colors`: Verify exporting a carousel with custom Hex colors succeeds.

### Tier 2: Boundary & Corner Cases (Negative validations / Edge conditions)
- **Carousel CRUD Boundaries**:
  11. `test_t2_create_carousel_empty_title`: Verify creating a carousel with an empty title string returns 400 Bad Request.
  12. `test_t2_create_carousel_zero_slides`: Verify creating a carousel draft with an empty slide array.
  13. `test_t2_create_carousel_nonexistent_user`: Verify creating a carousel draft for a non-existent User UUID fails (404).
  14. `test_t2_get_carousel_by_nonexistent_id`: Verify fetching a non-existent carousel ID returns 404.
  15. `test_t2_update_nonexistent_carousel`: Verify updating a non-existent carousel draft ID returns 404.
- **PDF Export & Limit Boundaries**:
  16. `test_t2_export_pdf_nonexistent_carousel`: Verify exporting a non-existent carousel ID returns 404.
  17. `test_t2_export_pdf_missing_user`: Verify exporting without a userId query parameter returns 400 Bad Request.
  18. `test_t2_export_pdf_empty_carousel`: Verify exporting a carousel with zero slides returns 400 Bad Request.
  19. `test_t2_export_pdf_unauthorized_user`: Verify exporting a carousel owned by another user returns 400 Bad Request or 403 Forbidden.
  20. `test_t2_export_pdf_limit_enforced`: Verify free tier monetization limits. After 5 exports, the 6th must return 400.
  21. `test_t2_export_pdf_pro_user_exempt`: Verify PRO tier users (User C) are exempt from monthly export limit boundaries (all 6 exports succeed).

### Tier 3: Cross-Feature Combinations
  22. `test_t3_create_export_delete_export`: Create draft -> export -> delete draft -> verify subsequent exports yield 404.
  23. `test_t3_deletion_retains_limits`: Verify deleting carousels does not decrement or reset the user's monthly export quota.
  24. `test_t3_multi_user_isolation`: Verify User B cannot edit User A's carousels.
  25. `test_t3_bulk_slide_export`: Verify saving and compiling a large deck (25 slides) into a PDF works.
  26. `test_t3_update_modified_export`: Verify that updating slides correctly updates the compiled PDF output structure.
  27. `test_t3_concurrency_race_condition`: Verify limits under concurrent loads using ThreadPoolExecutor (sends 6 concurrent requests, exactly 5 succeed).

### Tier 4: Real-world Workflow Scenario
  28. `test_t4_real_world_creator_workflow`: Simulates a complete Content Creator's journey: Create single slide -> Inspect -> Update with structured slides and styles -> List carousels -> Export PDF -> Exhaust limits -> Delete to clean up.

---

## 5. Local Execution Guide

Execute the test suite runner from the project root directory:
```powershell
python tests/run_tests.py
```

### Verification Behaviors:
- **Case A: Backend Offline (Service Not Running)**
  - Execute `python tests/run_tests.py` when the Spring Boot service is offline.
  - *Outcome*: Runner compiles files, reports successful compilation, prints a warning that backend is unreachable, and exits with status code `0`.
- **Case B: Syntax/Import Error**
  - Introduce a syntax error in `tests/test_carousel.py` (e.g. remove a colon).
  - Execute `python tests/run_tests.py`.
  - *Outcome*: Runner detects compilation failure and terminates with exit code `1`.
- **Case C: Backend Online**
  - Run the Spring Boot backend on port 8080.
  - Execute `python tests/run_tests.py`.
  - *Outcome*: Runner discovers active server, runs all 28 tests, outputting detailed pass/fail reports, and exits with status code `0` on success or `1` on failure.
