# Scope: E2E Test Suite Creation

## Architecture
- Base URL: http://localhost:8080/api
- Language/Framework: Python with `requests` and `unittest` or a standard testing framework.
- Folder Structure:
  - `tests/`
    - `test_carousel.py` (Tier 1, 2, 3, 4 tests)
    - `run_tests.py` (Test runner that discovers and executes tests, handling backend not running safely)

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | Test Infra Setup | Design/create the `tests/` folder and basic runner script, verifying safe exit if backend not running | None | DONE |
| 2 | Feature & Boundary Tests | Implement Tier 1 (Feature Coverage) and Tier 2 (Boundary/Corner Cases) tests | M1 | DONE |
| 3 | Advanced Tests | Implement Tier 3 (Cross-Feature Combinations) and Tier 4 (Real-world Workflow) tests | M2 | DONE |
| 4 | Integration & Verification | Run the test suite to verify graceful failure/exit code, write TEST_INFRA.md and TEST_READY.md | M3 | DONE |

## Interface Contracts
- See C:\Users\hy180\Desktop\money_maker_poc\PROJECT.md for REST API specifications.
