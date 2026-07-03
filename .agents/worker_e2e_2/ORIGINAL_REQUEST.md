## 2026-07-02T17:52:49Z

Your task is to refine and fix the E2E test suite under C:\Users\hy180\Desktop\money_maker_poc\tests\.
Challengers identified several design gaps in the first iteration:
1. Stateful limit leakage: positive export tests are bypassed with early returns if limits are already hit.
2. Order of execution dependency: alphabetically positive tests run before limit tests.
3. Invalid multi-user isolation: secondary user f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f is not seeded.
4. Missing concurrency testing.
5. Overly lax assertions on status codes.

Please implement the following fixes in the E2E test suite:
1. Reset API Hook: Add a call to POST /api/test/reset in setUpClass or setUp to clear all tables/export logs. The backend will implement this reset endpoint to support reproducible testing.
2. Seeded Users Contexts: Define three explicit seeded users:
   - User A (FREE): c1a85b9b-8d6e-44d7-a50d-d41982b6e147
   - User B (FREE): f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f
   - User C (PRO): d2b512ba-7711-4a11-b552-09f1d1982b70 (to verify they are exempt from monthly export limits).
3. Concurrency Stress Test: Implement test_t3_concurrency_race_condition using ThreadPoolExecutor to verify limits under parallel loads. Send 6 concurrent requests and verify that exactly 5 succeed.
4. Strict Assertions: Remove broad status arrays and check exact status codes (e.g. 201 for create, 400 for empty title/slides/limits, 403 or 400 for unauthorized, 404 for nonexistent).
5. PDF Content Validation: Remove all early-return bypasses from positive export tests. Strictly assert 200 OK, Content-Type, Content-Length, and %PDF- prefix.
6. Update C:\Users\hy180\Desktop\money_maker_poc\TEST_INFRA.md and TEST_READY.md to reflect the revised test cases, seeded users configuration, reset API hook, and verification command output.

Make sure all tests have verbose logging, detailed comments explaining the 'why' per the user's rules, and NO placeholders.
Verify your changes by running the compiler and test runner (python tests/run_tests.py) which must compile successfully and exit with 0 (since the backend is offline).

MANDATORY INTEGRITY WARNING:
> DO NOT CHEAT. All implementations must be genuine. DO NOT
> hardcode test results, create dummy/facade implementations, or
> circumvent the intended task. A Forensic Auditor will independently
> verify your work. Integrity violations WILL be detected and your
> work WILL be rejected.

Write your handoff.md under C:\Users\hy180\Desktop\money_maker_poc\.agents\worker_e2e_2\ and report back when finished.
