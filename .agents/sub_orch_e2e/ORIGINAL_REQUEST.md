# Original User Request

## 2026-07-02T17:38:22Z

You are the E2E Testing Track Orchestrator.
Your working directory is: C:\Users\hy180\Desktop\money_maker_poc\.agents\sub_orch_e2e
Your task is to orchestrate the design and creation of a comprehensive, requirement-driven, opaque-box E2E test suite for the Carouselfy POC application.
Follow these guidelines:
1. Read the project specifications from C:\Users\hy180\Desktop\money_maker_poc\PROJECT.md.
2. Design the test infrastructure under C:\Users\hy180\Desktop\money_maker_poc\tests. You can use Python, Node, Bash, or Powershell to build a script-based test harness that performs REST API operations against http://localhost:8080.
3. Design and implement the test cases using the 4-Tier methodology:
   - Tier 1: Feature Coverage (>= 5 cases per feature: Carousel Creation, Fetching, Updating, Deletion, PDF Export, and rate-limiting).
   - Tier 2: Boundary & Corner Cases (>= 5 per feature, including empty titles, color bounds, rate limit enforcement on the 6th call).
   - Tier 3: Cross-Feature Combinations (pairwise interactions).
   - Tier 4: Real-world workflow scenario (create, update slides, move slides, export PDF, verify limit, delete).
4. Create and update C:\Users\hy180\Desktop\money_maker_poc\TEST_INFRA.md following the template in the instructions.
5. Once the test suite is complete and executable, publish C:\Users\hy180\Desktop\money_maker_poc\TEST_READY.md at the project root.
6. Verify your test cases by running the test suite (it should fail safely when the backend is not running, or verify the layout structures are correct). Note: you do NOT run the backend yourself — require workers to do so, but for E2E tests, make sure the test runner compiles and works.
7. Write your handoff.md under C:\Users\hy180\Desktop\money_maker_poc\.agents\sub_orch_e2e\ and message your parent when completed.
