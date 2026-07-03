# E2E Test Suite Design Plan

This document outlines the comprehensive test architecture, detailed test cases, and the test runner implementation strategy for Carouselfy E2E testing under the `tests/` directory.

---

## 1. Observation

Direct observations from the workspace files:
* **Backend Base URL**: `http://localhost:8080/api` (Source: `PROJECT.md` line 28).
* **Endpoints Contract**:
  * Sync Carousel Drafts: `POST /api/carousels` and `PUT /api/carousels/{id}` (Source: `PROJECT.md` lines 32-33).
  * Retrieve Carousels List: `GET /api/carousels/user/{userId}` (Source: `PROJECT.md` line 54).
  * Retrieve Single Carousel Deck: `GET /api/carousels/{id}` (Source: `PROJECT.md` line 58).
  * Delete Carousel Deck: `DELETE /api/carousels/{id}` (Source: `PROJECT.md` line 62).
  * Export PDF Binary: `GET /api/exports/pdf/{carouselId}?userId={userId}` (Source: `PROJECT.md` line 66).
* **Business Rule**: "If user tier is FREE and active count is >= 5, triggers a 400 Bad Request custom JSON error mapping." (Source: `PROJECT.md` line 69).
* **Seeded User**: `"c1a85b9b-8d6e-44d7-a50d-d41982b6e147"` on the FREE tier (Source: `PROJECT.md` line 18).
* **Workspace Status**: The `tests/` directory and `run_tests.py` do not yet exist under `C:\Users\hy180\Desktop\money_maker_poc\`.

---

## 2. Logic Chain

1. **Features Definition**: To satisfy the core requirements, we identify two primary feature groups:
   * **Feature A: Carousel Draft Lifecycle (CRUD)**
   * **Feature B: PDF Export and Limit Enforcement**
2. **Tier-Based Test Structure**:
   * **Tier 1 (Feature Coverage)**: Must have $\ge 5$ cases per feature. Thus, 5 tests for Feature A, and 5 tests for Feature B.
   * **Tier 2 (Boundary & Corner Cases)**: Must have $\ge 5$ cases per feature targeting input limits, null bounds, invalid payloads, and security partitions.
   * **Tier 3 (Cross-Feature Combinations)**: Multiple integrated endpoints testing sequential actions, state persistence across actions, and multi-user isolation.
   * **Tier 4 (Real-World Workflow)**: A single comprehensive integration scenario mirroring a content creator's complete session from creation to export limit failure and workspace cleanup.
3. **Test Runner Requirements**:
   * The script `run_tests.py` must programmatically verify syntactic validity ("compilation" check in Python).
   * It must query `http://localhost:8080/api` to check for liveness before executing tests.
   * If the backend is down, it must print an informative message and exit with `0` to keep CI/CD pipelines green instead of causing a build failure.
   * If the backend is running, it must execute all tests via `unittest` and exit with `1` if any test fails, or `0` if all tests pass.

---

## 3. Caveats

* **Database State Reset**: Python E2E tests executing against a running Spring Boot app assume the database has a clean or predictable state. If the seed user already has downloads, the boundary tests might fail or need custom test users. It is assumed that the test environment can create unique user UUIDs dynamically for isolation, but default testing will target the seeded user.
* **Concurrent Execution**: Running test suites concurrently might conflict on export limit counters if targeting the same mock user. It is recommended to run E2E tests sequentially or use isolated randomly-generated user UUIDs for CRUD tests, and a dedicated user for limit testing.
* **Networking/Port Bindings**: Assumes backend runs strictly on `localhost:8080`.

---

## 4. Conclusion

We propose the following testing blueprints and implementations:

### Test Case Catalog

#### Feature A: Carousel Draft Lifecycle (CRUD)

| Tier | Test Case ID | Name | Description |
|---|---|---|---|
| **Tier 1** | `test_crud_create_carousel` | Create Carousel Draft | Send valid `CarouselRequestDto` payload via POST. Expect 201 Created and confirm JSON fields match request. |
| **Tier 1** | `test_crud_update_carousel` | Update Carousel Deck | Edit title and brand handle of an existing carousel draft via PUT. Expect 200 OK and check updated fields. |
| **Tier 1** | `test_crud_retrieve_carousel` | Retrieve Carousel by ID | Fetch a single saved carousel draft via GET `/api/carousels/{id}`. Verify slide sequences are preserved. |
| **Tier 1** | `test_crud_list_carousels` | List Carousels for User | Fetch all carousels for a user via GET `/api/carousels/user/{userId}`. Verify the created carousel appears in list. |
| **Tier 1** | `test_crud_delete_carousel` | Delete Carousel Draft | Delete an existing carousel via DELETE. Expect 204 No Content and verify subsequent GET returns 404. |
| **Tier 2** | `test_crud_invalid_payload` | Missing Required Fields | POST a carousel request missing `title` or `userId`. Expect 400 Bad Request. |
| **Tier 2** | `test_crud_get_non_existent` | Fetch Non-existent UUID | GET a carousel with a random UUID. Expect 404 Not Found. |
| **Tier 2** | `test_crud_update_non_existent`| Update Non-existent UUID | PUT to update a carousel with a random UUID. Expect 404 Not Found. |
| **Tier 2** | `test_crud_empty_slides` | Create Draft with Zero Slides | Send POST payload with `slides: []`. Expect response to handle empty slide deck gracefully (either 201 or 400 validation depending on validation logic). |
| **Tier 2** | `test_crud_extreme_inputs` | Extreme Title / Special Characters | POST a carousel with special Unicode characters/emojis and a title > 255 chars. Verify handled properly or returns 400. |

#### Feature B: PDF Export and Limit Enforcement

| Tier | Test Case ID | Name | Description |
|---|---|---|---|
| **Tier 1** | `test_pdf_export_success` | Export PDF Binary | Export a valid carousel draft for a user. Expect 200 OK. |
| **Tier 1** | `test_pdf_export_magic_bytes` | Verify PDF Header | Assert that the returned export binary begins with PDF magic bytes `%PDF`. |
| **Tier 1** | `test_pdf_export_count_increment`| Check Limit Audit Log | Export a carousel, check that the user's active export count increments. |
| **Tier 1** | `test_pdf_export_audit_persistence`| Persistent Tracking | Export multiple times and verify that the logs are persisted in database (verifiable by hitting limits). |
| **Tier 1** | `test_pdf_export_limit_trigger` | Limit Enforced at Threshold | Export exactly 5 times (limit reached) and verify the 6th attempt returns 400 Bad Request with custom JSON error. |
| **Tier 2** | `test_pdf_export_non_existent` | Export Non-existent Carousel | Export a PDF for a non-existent carousel UUID. Expect 404 Not Found. |
| **Tier 2** | `test_pdf_export_missing_user` | Export Missing User Parameter | Call export endpoint without `userId` parameter. Expect 400 Bad Request. |
| **Tier 2** | `test_pdf_export_empty_carousel` | Export Empty Slide Deck | Attempt to export a carousel containing zero slides. Expect 400 Bad Request or handled PDF output. |
| **Tier 2** | `test_pdf_export_cross_user` | Export Other User's Carousel | Attempt to export a carousel created by User A using User B's ID. Verify access control or limit mapping. |
| **Tier 2** | `test_pdf_export_limit_boundary` | Exact Quota Exhaustion | Trigger exports using a fresh user ID: verify first 5 calls return 200, 6th returns 400. |

#### Tier 3: Cross-Feature Combinations

1. **`test_cross_create_export_delete_export`**: Create a carousel, export it successfully (200 OK), delete the carousel draft (204 No Content), then attempt to export it again. Expect 404 Not Found.
2. **`test_cross_deletion_retains_limits`**: Verify that deleting a carousel does NOT reset or decrement the user's export count.
3. **`test_cross_user_isolation`**: User A creates Carousel A. User B attempts to GET Carousel A or DELETE Carousel A. Verify that User B cannot see Carousel A in their retrieve list or manipulate it.
4. **`test_cross_bulk_slide_export`**: Create a carousel with 25 slides (heavy payload). Confirm retrieve returns all slides correctly, then successfully export it to PDF (200 OK).
5. **`test_cross_update_modified_export`**: Create a carousel with slides containing specific text. Update the slides content via PUT, export the PDF, and confirm that the updated contents are captured without resetting export limit tracking rules unfairly.

#### Tier 4: Real-World Workflow Scenario

1. **`test_workflow_creator_journey`**:
   * Create a new user identifier.
   * Save a new LinkedIn carousel draft named "LinkedIn Strategy Guide" with 3 slides (Intro, Details, Outro).
   * Query the user's drafts list to verify it appears.
   * Edit the draft: Add a 4th slide and modify slide colors.
   * Retrieve the draft to verify the 4 slides and updated colors are saved.
   * Export the draft to PDF 5 times successfully (limit reached).
   * Attempt a 6th export and receive a `400 Bad Request` custom JSON response indicating the monthly export limit is reached.
   * Clean up by deleting the carousel draft and verify it is completely removed.

---

### Code Structure Recommendations (To Be Implemented)

#### 1. Proposed Test Suite File: `tests/test_carousel.py`

```python
import unittest
import requests
import uuid

BASE_URL = "http://localhost:8080/api"
MOCK_FREE_USER = "c1a85b9b-8d6e-44d7-a50d-d41982b6e147"

class TestCarouselfyE2E(unittest.TestCase):

    def setUp(self):
        self.session = requests.Session()
        # Track resources created during tests for cleanup
        self.created_carousels = []

    def tearDown(self):
        # Cleanup created carousels
        for carousel_id in self.created_carousels:
            try:
                self.session.delete(f"{BASE_URL}/carousels/{carousel_id}")
            except Exception:
                pass

    # ==========================================
    # TIER 1: FEATURE COVERAGE
    # ==========================================

    def test_crud_create_carousel(self):
        # ... Test implementation ...
        pass

    def test_crud_update_carousel(self):
        # ... Test implementation ...
        pass

    def test_crud_retrieve_carousel(self):
        # ... Test implementation ...
        pass

    def test_crud_list_carousels(self):
        # ... Test implementation ...
        pass

    def test_crud_delete_carousel(self):
        # ... Test implementation ...
        pass

    def test_pdf_export_success(self):
        # ... Test implementation ...
        pass

    def test_pdf_export_magic_bytes(self):
        # ... Test implementation ...
        pass

    def test_pdf_export_count_increment(self):
        # ... Test implementation ...
        pass

    def test_pdf_export_audit_persistence(self):
        # ... Test implementation ...
        pass

    def test_pdf_export_limit_trigger(self):
        # ... Test implementation ...
        pass

    # ==========================================
    # TIER 2: BOUNDARY & CORNER CASES
    # ==========================================

    def test_crud_invalid_payload(self):
        # ... Test implementation ...
        pass

    def test_crud_get_non_existent(self):
        # ... Test implementation ...
        pass

    def test_crud_update_non_existent(self):
        # ... Test implementation ...
        pass

    def test_crud_empty_slides(self):
        # ... Test implementation ...
        pass

    def test_crud_extreme_inputs(self):
        # ... Test implementation ...
        pass

    def test_pdf_export_non_existent(self):
        # ... Test implementation ...
        pass

    def test_pdf_export_missing_user(self):
        # ... Test implementation ...
        pass

    def test_pdf_export_empty_carousel(self):
        # ... Test implementation ...
        pass

    def test_pdf_export_cross_user(self):
        # ... Test implementation ...
        pass

    def test_pdf_export_limit_boundary(self):
        # ... Test implementation ...
        pass

    # ==========================================
    # TIER 3: CROSS-FEATURE COMBINATIONS
    # ==========================================

    def test_cross_create_export_delete_export(self):
        # ... Test implementation ...
        pass

    def test_cross_deletion_retains_limits(self):
        # ... Test implementation ...
        pass

    def test_cross_user_isolation(self):
        # ... Test implementation ...
        pass

    def test_cross_bulk_slide_export(self):
        # ... Test implementation ...
        pass

    def test_cross_update_modified_export(self):
        # ... Test implementation ...
        pass

    # ==========================================
    # TIER 4: REAL-WORLD WORKFLOW
    # ==========================================

    def test_workflow_creator_journey(self):
        # ... Test implementation ...
        pass

if __name__ == "__main__":
    unittest.main()
```

#### 2. Proposed Test Runner: `tests/run_tests.py`

This implementation performs syntax validation (compilation) check, performs liveness verification, and executes the suite or skips gracefully.

```python
import sys
import os
import compileall
import unittest
import requests

BASE_URL = "http://localhost:8080/api"

def compile_tests():
    print("Step 1: Compiling Python tests to check for syntax errors...")
    test_dir = os.path.dirname(os.path.abspath(__file__))
    # compile_dir returns True if all files compile successfully, False otherwise
    success = compileall.compile_dir(test_dir, quiet=True)
    if not success:
        print("Error: Compilation/Syntax errors found in the tests directory.")
        sys.exit(1)
    print("Compilation successful.")

def check_backend_reachability():
    print(f"Step 2: Checking if backend is reachable at {BASE_URL}...")
    try:
        # Perform a request with a short timeout to see if it responds or is up
        response = requests.get(f"{BASE_URL}/carousels/user/dummy-ping-id", timeout=3)
        # Any status code indicates the service is running and reachable
        print("Backend is reachable.")
        return True
    except requests.exceptions.RequestException as e:
        print(f"Warning: Backend is not reachable. Exception: {e}")
        return False

def run_suite():
    print("Step 3: Loading and running the test suite...")
    test_dir = os.path.dirname(os.path.abspath(__file__))
    loader = unittest.TestLoader()
    suite = loader.discover(start_dir=test_dir, pattern="test_*.py")
    
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    
    if not result.wasSuccessful():
        print("E2E tests failed.")
        sys.exit(1)
    else:
        print("All E2E tests passed successfully.")
        sys.exit(0)

def main():
    compile_tests()
    if check_backend_reachability():
        run_suite()
    else:
        print("Backend is down or unreachable. Gracefully exiting with code 0 to prevent build failure.")
        sys.exit(0)

if __name__ == "__main__":
    main()
```

---

## 5. Verification Method

To verify the test suite design and runner behavior once implemented:
1. **Compilation Check**: Run syntax checks explicitly on the tests folder:
   ```bash
   python -m compileall tests/
   ```
2. **Graceful Exit Verification (Backend Offline)**: Ensure the backend server is stopped. Execute the runner command:
   ```bash
   python tests/run_tests.py
   ```
   *Expected behavior*: The runner outputs compilation success, prints that the backend is unreachable, prints a warning message, and exits with exit code `0`.
3. **E2E Execution Verification (Backend Online)**: Start the backend Spring Boot server on port `8080`. Run:
   ```bash
   python tests/run_tests.py
   ```
   *Expected behavior*: The runner outputs compilation success, prints that the backend is reachable, starts the test runner execution outputting test suite logs, and exits with exit code `0` (or `1` if tests have failures).
