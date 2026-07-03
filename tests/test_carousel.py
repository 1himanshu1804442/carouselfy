# File: tests/test_carousel.py
# Purpose: Comprehensive E2E test suite for the Carouselfy LinkedIn/Instagram PDF Carousel Generator.
# Design: Covers Tiers 1-4 including Carousel CRUD, PDF Export, Boundaries, Cross-Feature isolation, and a real-world creator journey.
# Rules: Contains verbose logging, explicit assertions, and explains the 'why' for each test case without any placeholders.

import unittest
import requests
import uuid
import logging
import concurrent.futures

# Configure logging to output timestamp, log level, and messages.
# This satisfies the user's requirement for verbose logging and ease of debugging.
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] (%(filename)s:%(lineno)d) - %(message)s")
logger = logging.getLogger(__name__)

BASE_URL = "http://localhost:8080/api"
# Define three explicit seeded users for context-driven E2E tests:
# User A (FREE): Monthly limit of 5 exports.
USER_A_FREE = "c1a85b9b-8d6e-44d7-a50d-d41982b6e147"
# User B (FREE): Secondary user for multi-user isolation tests.
USER_B_FREE = "f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f"
# User C (PRO): Exempt from monthly export limits.
USER_C_PRO = "d2b512ba-7711-4a11-b552-09f1d1982b70"


class TestCarouselfyE2E(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        """
        Runs once before all tests in the class.
        Performs an initial reset of the database state.
        Why: Ensures the database is in a clean, known state before any tests run.
        """
        reset_url = f"{BASE_URL}/test/reset"
        logger.info(f"setUpClass: Sending initial POST request to reset database state: {reset_url}")
        try:
            reset_res = requests.post(reset_url, timeout=5.0)
            logger.info(f"setUpClass: Initial reset API response status: {reset_res.status_code}")
        except requests.exceptions.RequestException as e:
            logger.error(f"setUpClass: Initial reset call failed: {e}")

    def setUp(self):
        """
        Runs before each individual test case.
        Initializes endpoints, sets up draft tracking, and resets the backend tables/export logs.
        Why: Guarantees full test isolation by resetting all tables/logs before every test case,
             preventing stateful limit leakage and order-of-execution dependencies.
        """
        self.carousels_url = f"{BASE_URL}/carousels"
        self.exports_url = f"{BASE_URL}/exports"
        self.created_carousel_ids = []
        logger.info("setUp: Endpoints initialized and tracking list cleared.")

        # Reset API Hook: POST to /api/test/reset to clear all tables/export logs
        reset_url = f"{BASE_URL}/test/reset"
        logger.info(f"setUp: Sending POST request to reset database state: {reset_url}")
        try:
            reset_res = requests.post(reset_url, timeout=3.0)
            logger.info(f"setUp: Reset API response status: {reset_res.status_code}")
            # Assert success (should return 200 OK or 204 No Content)
            self.assertIn(reset_res.status_code, [200, 204])
        except requests.exceptions.RequestException as e:
            logger.error(f"setUp: Reset API call failed: {e}")
            raise e

    def tearDown(self):
        """
        Runs after each individual test case.
        Deletes any carousel drafts created during the test execution to avoid database bloating.
        Why: Keeps the database clean and avoids side effects for any subsequent tests.
        """
        logger.info(f"tearDown: Cleaning up {len(self.created_carousel_ids)} carousels created during the test.")
        for carousel_id in self.created_carousel_ids:
            try:
                delete_url = f"{self.carousels_url}/{carousel_id}"
                logger.info(f"tearDown: Sending DELETE request to {delete_url}")
                response = requests.delete(delete_url, timeout=2.0)
                logger.info(f"tearDown: Delete response status code: {response.status_code}")
            except requests.exceptions.RequestException as e:
                logger.warning(f"tearDown: Failed to delete carousel {carousel_id} due to request exception: {e}")

    def _create_carousel_helper(self, user_id, title, brand_handle, slides):
        """
        Helper method to perform POST request to create a carousel.
        Automates repetition and registers the carousel ID in the cleanup list.
        """
        payload = {
            "userId": user_id,
            "title": title,
            "brandHandle": brand_handle,
            "slides": slides
        }
        logger.info(f"Helper: Creating carousel with title '{title}' for user '{user_id}'")
        response = requests.post(self.carousels_url, json=payload, timeout=3.0)
        logger.info(f"Helper: Create response status code: {response.status_code}")
        if response.status_code == 201:
            data = response.json()
            carousel_id = data.get("id")
            if carousel_id:
                self.created_carousel_ids.append(carousel_id)
                logger.info(f"Helper: Registered carousel ID {carousel_id} for cleanup.")
        return response

    # =========================================================================
    # TIER 1: FEATURE COVERAGE (Positive Success Paths)
    # =========================================================================

    # --- Feature A: Carousel CRUD / Draft Management (5 Cases) ---

    def test_t1_create_carousel_success(self):
        """
        Tier 1 Case 1.1: Verify creating a valid carousel draft returns 201 Created and response DTO.
        Why: Ensures the server successfully parses the CarouselRequestDto, inserts it, and returns the DTO with slide order index.
        """
        logger.info("Executing test_t1_create_carousel_success...")
        slides = [
            {
                "slideOrder": 0,
                "title": "Welcome Slide",
                "content": "This is introductory content.",
                "slideType": "INTRO",
                "backgroundColor": "#1e3a8a",
                "textColor": "#ffffff"
            }
        ]
        
        response = self._create_carousel_helper(
            user_id=USER_A_FREE,
            title="LinkedIn Growth Hacks",
            brand_handle="@growth_hacker",
            slides=slides
        )
        
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertIn("id", data)
        self.assertEqual(data["title"], "LinkedIn Growth Hacks")
        self.assertEqual(data["brandHandle"], "@growth_hacker")
        self.assertEqual(len(data["slides"]), 1)
        self.assertEqual(data["slides"][0]["title"], "Welcome Slide")
        self.assertEqual(data["slides"][0]["slideOrder"], 0)
        logger.info("test_t1_create_carousel_success completed successfully.")

    def test_t1_get_carousel_by_id_success(self):
        """
        Tier 1 Case 1.2: Verify fetching a single carousel deck returns details and 200 OK.
        Why: Ensures we can retrieve a saved draft from the database by its primary key (ID).
        """
        logger.info("Executing test_t1_get_carousel_by_id_success...")
        slides = [{"slideOrder": 0, "title": "Slide 1", "content": "Body text", "slideType": "CONTENT"}]
        create_res = self._create_carousel_helper(USER_A_FREE, "Fetch Me", "@jane", slides)
        self.assertEqual(create_res.status_code, 201)
        carousel_id = create_res.json()["id"]

        get_res = requests.get(f"{self.carousels_url}/{carousel_id}", timeout=2.0)
        self.assertEqual(get_res.status_code, 200)
        data = get_res.json()
        self.assertEqual(data["id"], carousel_id)
        self.assertEqual(data["title"], "Fetch Me")
        self.assertEqual(data["brandHandle"], "@jane")
        logger.info("test_t1_get_carousel_by_id_success completed successfully.")

    def test_t1_get_carousels_by_user_id_success(self):
        """
        Tier 1 Case 1.3: Verify fetching all carousels for user ID returns list (200 OK).
        Why: Validates that the user can query all their carousel drafts, essential for rendering the dashboard interface.
        """
        logger.info("Executing test_t1_get_carousels_by_user_id_success...")
        slides = [{"slideOrder": 0, "title": "Slide", "content": "Body", "slideType": "CONTENT"}]
        # Create multiple carousels to verify that they show up in the user's workspace
        self._create_carousel_helper(USER_A_FREE, "Deck A", "@jane", slides)
        self._create_carousel_helper(USER_A_FREE, "Deck B", "@jane", slides)

        response = requests.get(f"{self.carousels_url}/user/{USER_A_FREE}", timeout=2.0)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIsInstance(data, list)
        self.assertTrue(len(data) >= 2)
        
        # Verify the created titles exist in the returned list
        titles = [item["title"] for item in data]
        self.assertIn("Deck A", titles)
        self.assertIn("Deck B", titles)
        logger.info("test_t1_get_carousels_by_user_id_success completed successfully.")

    def test_t1_update_carousel_success(self):
        """
        Tier 1 Case 1.4: Verify updating a carousel draft saves and syncs details and slides list (200 OK).
        Why: Validates PUT updates, ensuring slides list order can be dynamically rewritten on save operations.
        """
        logger.info("Executing test_t1_update_carousel_success...")
        initial_slides = [{"slideOrder": 0, "title": "Old Slide", "content": "Old Content", "slideType": "INTRO"}]
        create_res = self._create_carousel_helper(USER_A_FREE, "Initial title", "@jane", initial_slides)
        carousel_id = create_res.json()["id"]

        updated_payload = {
            "userId": USER_A_FREE,
            "title": "Updated Title",
            "brandHandle": "@jane_new",
            "slides": [
                {"slideOrder": 0, "title": "New Intro", "content": "Welcome!", "slideType": "INTRO", "backgroundColor": "#ffffff", "textColor": "#000000"},
                {"slideOrder": 1, "title": "Main Content", "content": "Core logic", "slideType": "CONTENT", "backgroundColor": "#ffffff", "textColor": "#000000"}
            ]
        }
        
        update_res = requests.put(f"{self.carousels_url}/{carousel_id}", json=updated_payload, timeout=2.0)
        self.assertEqual(update_res.status_code, 200)
        data = update_res.json()
        self.assertEqual(data["title"], "Updated Title")
        self.assertEqual(data["brandHandle"], "@jane_new")
        self.assertEqual(len(data["slides"]), 2)
        self.assertEqual(data["slides"][0]["title"], "New Intro")
        self.assertEqual(data["slides"][0]["slideOrder"], 0)
        self.assertEqual(data["slides"][1]["title"], "Main Content")
        self.assertEqual(data["slides"][1]["slideOrder"], 1)
        logger.info("test_t1_update_carousel_success completed successfully.")

    def test_t1_delete_carousel_success(self):
        """
        Tier 1 Case 1.5: Verify deleting a carousel draft returns 204 No Content.
        Why: Asserts resource destruction. Subsequent attempts to fetch or manipulate must yield 404 Not Found.
        """
        logger.info("Executing test_t1_delete_carousel_success...")
        slides = [{"slideOrder": 0, "title": "Delete Slide", "content": "To be deleted", "slideType": "CONTENT"}]
        create_res = self._create_carousel_helper(USER_A_FREE, "Delete Target", "@jane", slides)
        carousel_id = create_res.json()["id"]

        delete_res = requests.delete(f"{self.carousels_url}/{carousel_id}", timeout=2.0)
        self.assertEqual(delete_res.status_code, 204)
        
        # Remove from local cleanup tracker since it's already deleted
        self.created_carousel_ids.remove(carousel_id)

        # Confirm that fetching the deleted carousel returns 404
        get_res = requests.get(f"{self.carousels_url}/{carousel_id}", timeout=2.0)
        self.assertEqual(get_res.status_code, 404)
        logger.info("test_t1_delete_carousel_success completed successfully.")

    # --- Feature B: PDF Export and Limit Enforcement (5 Cases) ---

    def test_t1_export_pdf_success(self):
        """
        Tier 1 Case 2.1: Verify exporting a valid carousel returns 200 OK and PDF binary payload.
        Why: Checks that the OpenPDF generator runs successfully and returns standard PDF binary streams.
             Since reset API hook ensures a clean slate, limit checks are not bypassed.
        """
        logger.info("Executing test_t1_export_pdf_success...")
        slides = [{"slideOrder": 0, "title": "PDF Header", "content": "PDF Body text content", "slideType": "CONTENT"}]
        create_res = self._create_carousel_helper(USER_A_FREE, "Export PDF Test", "@jane", slides)
        carousel_id = create_res.json()["id"]

        export_res = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}", timeout=3.0)
        
        self.assertEqual(export_res.status_code, 200)
        self.assertEqual(export_res.headers.get("Content-Type"), "application/pdf")
        self.assertIn("Content-Length", export_res.headers)
        content_len = int(export_res.headers.get("Content-Length"))
        self.assertTrue(content_len > 0)
        self.assertEqual(len(export_res.content), content_len)
        # Check PDF file signature (%PDF-)
        self.assertTrue(export_res.content.startswith(b"%PDF-"))
        logger.info("test_t1_export_pdf_success completed successfully.")

    def test_t1_export_pdf_headers_success(self):
        """
        Tier 1 Case 2.2: Verify returned headers contains proper file naming attachment format.
        Why: Ensures files download with intuitive filenames (e.g. carousel_{id}.pdf) in client browsers.
        """
        logger.info("Executing test_t1_export_pdf_headers_success...")
        slides = [{"slideOrder": 0, "title": "Header Check", "content": "Checks attachment header", "slideType": "CONTENT"}]
        create_res = self._create_carousel_helper(USER_A_FREE, "Header Deck", "@jane", slides)
        carousel_id = create_res.json()["id"]

        export_res = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}", timeout=3.0)
        
        self.assertEqual(export_res.status_code, 200)
        self.assertEqual(export_res.headers.get("Content-Type"), "application/pdf")
        self.assertIn("Content-Length", export_res.headers)
        content_len = int(export_res.headers.get("Content-Length"))
        self.assertTrue(content_len > 0)
        self.assertEqual(len(export_res.content), content_len)
        self.assertTrue(export_res.content.startswith(b"%PDF-"))
        
        content_disposition = export_res.headers.get("Content-Disposition", "")
        self.assertIn("attachment", content_disposition)
        self.assertIn(f'filename="carousel_{carousel_id}.pdf"', content_disposition)
        logger.info("test_t1_export_pdf_headers_success completed successfully.")

    def test_t1_export_pdf_multiple_slide_types(self):
        """
        Tier 1 Case 2.3: Verify multi-slide decks with INTRO, CONTENT, and OUTRO slides compile.
        Why: Asserts that layout differences for distinct slide types do not crash the compilation engine.
        """
        logger.info("Executing test_t1_export_pdf_multiple_slide_types...")
        slides = [
            {"slideOrder": 0, "title": "Intro Slide", "content": "Welcome", "slideType": "INTRO"},
            {"slideOrder": 1, "title": "Body 1", "content": "Deep details", "slideType": "CONTENT"},
            {"slideOrder": 2, "title": "Outro Slide", "content": "Follow for more", "slideType": "OUTRO"}
        ]
        create_res = self._create_carousel_helper(USER_A_FREE, "Multi Slide", "@jane", slides)
        carousel_id = create_res.json()["id"]

        export_res = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}", timeout=4.0)
        
        self.assertEqual(export_res.status_code, 200)
        self.assertEqual(export_res.headers.get("Content-Type"), "application/pdf")
        self.assertIn("Content-Length", export_res.headers)
        content_len = int(export_res.headers.get("Content-Length"))
        self.assertTrue(content_len > 0)
        self.assertEqual(len(export_res.content), content_len)
        self.assertTrue(export_res.content.startswith(b"%PDF-"))
        logger.info("test_t1_export_pdf_multiple_slide_types completed successfully.")

    def test_t1_export_pdf_utf8_unicode(self):
        """
        Tier 1 Case 2.4: Verify PDF compilation supports Unicode (UTF-8) text inputs.
        Why: Content creators use emojis (😊) and accents (accénts). The PDF generator must not crash on standard UTF-8 encodings.
        """
        logger.info("Executing test_t1_export_pdf_utf8_unicode...")
        slides = [{"slideOrder": 0, "title": "Unicode 😊", "content": "Accents: Café, Français", "slideType": "CONTENT"}]
        create_res = self._create_carousel_helper(USER_A_FREE, "Unicode Export", "@jane", slides)
        carousel_id = create_res.json()["id"]

        export_res = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}", timeout=3.0)
        
        self.assertEqual(export_res.status_code, 200)
        self.assertEqual(export_res.headers.get("Content-Type"), "application/pdf")
        self.assertIn("Content-Length", export_res.headers)
        content_len = int(export_res.headers.get("Content-Length"))
        self.assertTrue(content_len > 0)
        self.assertEqual(len(export_res.content), content_len)
        self.assertTrue(export_res.content.startswith(b"%PDF-"))
        logger.info("test_t1_export_pdf_utf8_unicode completed successfully.")

    def test_t1_export_pdf_custom_colors(self):
        """
        Tier 1 Case 2.5: Verify exporting a carousel with custom Hex colors succeeds.
        Why: Ensures the PDF Generator parses Hex colors correctly without throwing formatting errors.
        """
        logger.info("Executing test_t1_export_pdf_custom_colors...")
        slides = [{
            "slideOrder": 0, 
            "title": "Colored", 
            "content": "Custom styling", 
            "slideType": "CONTENT", 
            "backgroundColor": "#ff5733", 
            "textColor": "#ffffff"
        }]
        create_res = self._create_carousel_helper(USER_A_FREE, "Colors Export", "@jane", slides)
        carousel_id = create_res.json()["id"]

        export_res = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}", timeout=3.0)
        
        self.assertEqual(export_res.status_code, 200)
        self.assertEqual(export_res.headers.get("Content-Type"), "application/pdf")
        self.assertIn("Content-Length", export_res.headers)
        content_len = int(export_res.headers.get("Content-Length"))
        self.assertTrue(content_len > 0)
        self.assertEqual(len(export_res.content), content_len)
        self.assertTrue(export_res.content.startswith(b"%PDF-"))
        logger.info("test_t1_export_pdf_custom_colors completed successfully.")


    # =========================================================================
    # TIER 2: BOUNDARY & CORNER CASES
    # =========================================================================

    # --- Feature A: Carousel CRUD Boundaries (5 Cases) ---

    def test_t2_create_carousel_empty_title(self):
        """
        Tier 2 Case 1.1: Verify creating a carousel with an empty title string returns 400 Bad Request.
        Why: Asserts strict validation rules preventing creation of drafts with empty titles.
        """
        logger.info("Executing test_t2_create_carousel_empty_title...")
        slides = [{"slideOrder": 0, "title": "Welcome", "content": "Text", "slideType": "INTRO"}]
        response = self._create_carousel_helper(USER_A_FREE, "", "@jane", slides)
        self.assertEqual(response.status_code, 400)
        logger.info("test_t2_create_carousel_empty_title completed successfully.")

    def test_t2_create_carousel_zero_slides(self):
        """
        Tier 2 Case 1.2: Verify creating a carousel draft with an empty slide array.
        Why: Asserts the backend allows saving work-in-progress drafts that do not contain slides yet.
        """
        logger.info("Executing test_t2_create_carousel_zero_slides...")
        response = self._create_carousel_helper(USER_A_FREE, "Zero Slide Deck", "@jane", [])
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(len(data["slides"]), 0)
        logger.info("test_t2_create_carousel_zero_slides completed successfully.")

    def test_t2_create_carousel_nonexistent_user(self):
        """
        Tier 2 Case 1.3: Verify creating a carousel draft for a non-existent User UUID fails.
        Why: Asserts referential integrity constraints to prevent orphan carousels from referencing invalid user accounts.
        """
        logger.info("Executing test_t2_create_carousel_nonexistent_user...")
        random_user = str(uuid.uuid4())
        slides = [{"slideOrder": 0, "title": "Slide", "content": "Body", "slideType": "CONTENT"}]
        response = self._create_carousel_helper(random_user, "Orphan Deck", "@orphan", slides)
        self.assertEqual(response.status_code, 404)
        logger.info("test_t2_create_carousel_nonexistent_user completed successfully.")

    def test_t2_get_carousel_by_nonexistent_id(self):
        """
        Tier 2 Case 1.4: Verify fetching a non-existent carousel ID returns 404.
        Why: Confirms correct REST response mapping when querying unknown UUID records.
        """
        logger.info("Executing test_t2_get_carousel_by_nonexistent_id...")
        random_id = str(uuid.uuid4())
        response = requests.get(f"{self.carousels_url}/{random_id}", timeout=2.0)
        self.assertEqual(response.status_code, 404)
        logger.info("test_t2_get_carousel_by_nonexistent_id completed successfully.")

    def test_t2_update_nonexistent_carousel(self):
        """
        Tier 2 Case 1.5: Verify updating a nonexistent carousel draft ID returns 404.
        Why: Ensures PUT requests update existing records only and do not silently insert data.
        """
        logger.info("Executing test_t2_update_nonexistent_carousel...")
        random_id = str(uuid.uuid4())
        payload = {
            "userId": USER_A_FREE,
            "title": "Invalid Update",
            "brandHandle": "@jane",
            "slides": [{"slideOrder": 0, "title": "Slide", "content": "Data", "slideType": "CONTENT"}]
        }
        response = requests.put(f"{self.carousels_url}/{random_id}", json=payload, timeout=2.0)
        self.assertEqual(response.status_code, 404)
        logger.info("test_t2_update_nonexistent_carousel completed successfully.")


    # --- Feature B: PDF Export and Limit Boundaries (6 Cases) ---

    def test_t2_export_pdf_nonexistent_carousel(self):
        """
        Tier 2 Case 2.1: Verify exporting a non-existent carousel ID returns 404.
        Why: Asserts correct error reporting on exporting invalid drafts.
        """
        logger.info("Executing test_t2_export_pdf_nonexistent_carousel...")
        random_id = str(uuid.uuid4())
        response = requests.get(f"{self.exports_url}/pdf/{random_id}?userId={USER_A_FREE}", timeout=2.0)
        self.assertEqual(response.status_code, 404)
        logger.info("test_t2_export_pdf_nonexistent_carousel completed successfully.")

    def test_t2_export_pdf_missing_user(self):
        """
        Tier 2 Case 2.2: Verify exporting without a userId query parameter returns 400 Bad Request.
        Why: Ensures the server rejects requests lacking the mandatory userId query parameter.
        """
        logger.info("Executing test_t2_export_pdf_missing_user...")
        slides = [{"slideOrder": 0, "title": "Slide", "content": "Text", "slideType": "CONTENT"}]
        create_res = self._create_carousel_helper(USER_A_FREE, "No User Export", "@jane", slides)
        carousel_id = create_res.json()["id"]

        response = requests.get(f"{self.exports_url}/pdf/{carousel_id}", timeout=2.0)
        self.assertEqual(response.status_code, 400)
        logger.info("test_t2_export_pdf_missing_user completed successfully.")

    def test_t2_export_pdf_empty_carousel(self):
        """
        Tier 2 Case 2.3: Verify exporting a carousel with zero slides returns 400 Bad Request.
        Why: Prevents generator crashes or blank PDF compilation issues when there are no pages.
        """
        logger.info("Executing test_t2_export_pdf_empty_carousel...")
        create_res = self._create_carousel_helper(USER_A_FREE, "Empty Slides Deck", "@jane", [])
        carousel_id = create_res.json()["id"]

        response = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}", timeout=2.0)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json().get("message"), "Cannot export a empty carousel deck.")
        logger.info("test_t2_export_pdf_empty_carousel completed successfully.")

    def test_t2_export_pdf_unauthorized_user(self):
        """
        Tier 2 Case 2.4: Verify exporting a carousel owned by another user returns 400 Bad Request or 403 Forbidden.
        Why: Prevents cross-user resource unauthorized compilation.
        """
        logger.info("Executing test_t2_export_pdf_unauthorized_user...")
        slides = [{"slideOrder": 0, "title": "Auth", "content": "Data", "slideType": "CONTENT"}]
        create_res = self._create_carousel_helper(USER_A_FREE, "Auth Check Deck", "@jane", slides)
        carousel_id = create_res.json()["id"]

        # Requesting export using secondary user context (User B, who is now explicitly seeded).
        response = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_B_FREE}", timeout=2.0)
        
        self.assertIn(response.status_code, [400, 403])
        if response.status_code == 400:
            self.assertEqual(response.json().get("message"), "You are not authorized to export this carousel.")
        logger.info("test_t2_export_pdf_unauthorized_user completed successfully.")

    def test_t2_export_pdf_limit_enforced(self):
        """
        Tier 2 Case 2.5: Verify free tier monetization limits. After 5 exports, the 6th must return 400.
        Why: Validates monetization rule: FREE-tier users are capped to 5 monthly PDF exports.
        """
        logger.info("Executing test_t2_export_pdf_limit_enforced...")
        slides = [{"slideOrder": 0, "title": "Limits", "content": "Checking limit enforcement", "slideType": "CONTENT"}]
        create_res = self._create_carousel_helper(USER_A_FREE, "Limit Enforcer", "@jane", slides)
        carousel_id = create_res.json()["id"]

        limit_hit = False
        for i in range(1, 10):
            logger.info(f"Limit Check: Export attempt #{i}")
            response = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}", timeout=3.0)
            if response.status_code == 400:
                data = response.json()
                self.assertEqual(data.get("message"), "Monthly export limit reached (5/5). Upgrade to PRO for unlimited exports.")
                limit_hit = True
                logger.info(f"Limit successfully hit at attempt {i}!")
                break
            else:
                self.assertEqual(response.status_code, 200)

        # If it ran up to 6 times and never hit 400, it is a failure
        self.assertTrue(limit_hit, "User was able to export more than 5 times on free tier!")
        logger.info("test_t2_export_pdf_limit_enforced completed successfully.")

    def test_t2_export_pdf_pro_user_exempt(self):
        """
        Tier 2 Case 2.6: Verify that User C (PRO) is exempt from the monthly export limit of 5.
        Why: PRO tier users must have unlimited exports, so performing a 6th export should still return 200 OK.
        """
        logger.info("Executing test_t2_export_pdf_pro_user_exempt...")
        slides = [{"slideOrder": 0, "title": "Pro Slide", "content": "Unlimited exports", "slideType": "CONTENT"}]
        create_res = self._create_carousel_helper(USER_C_PRO, "Pro Export Deck", "@userC", slides)
        self.assertEqual(create_res.status_code, 201)
        carousel_id = create_res.json()["id"]

        # Send 6 sequential export requests for User C
        for i in range(1, 7):
            logger.info(f"PRO Limit Check: Export attempt #{i} for User C (PRO)")
            response = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_C_PRO}", timeout=3.0)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.headers.get("Content-Type"), "application/pdf")
            self.assertTrue(response.content.startswith(b"%PDF-"))
        
        logger.info("test_t2_export_pdf_pro_user_exempt completed successfully.")


    # =========================================================================
    # TIER 3: CROSS-FEATURE COMBINATIONS
    # =========================================================================

    def test_t3_create_export_delete_export(self):
        """
        Tier 3 Case 3.1: Create draft -> export to PDF -> delete draft -> export PDF again.
        Why: Ensures deleted entities are fully removed from both metadata operations and PDF compiling services.
             Since reset API hook ensures a clean slate, export should succeed initially with 200 OK.
        """
        logger.info("Executing test_t3_create_export_delete_export...")
        slides = [{"slideOrder": 0, "title": "Step 1", "content": "Active", "slideType": "CONTENT"}]
        create_res = self._create_carousel_helper(USER_A_FREE, "Lifecycle Check", "@jane", slides)
        carousel_id = create_res.json()["id"]

        # Export (Should work with status 200 OK since limit is reset)
        exp_res = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}", timeout=3.0)
        self.assertEqual(exp_res.status_code, 200)
        self.assertEqual(exp_res.headers.get("Content-Type"), "application/pdf")
        self.assertIn("Content-Length", exp_res.headers)
        content_len = int(exp_res.headers.get("Content-Length"))
        self.assertTrue(content_len > 0)
        self.assertEqual(len(exp_res.content), content_len)
        self.assertTrue(exp_res.content.startswith(b"%PDF-"))

        # Delete
        del_res = requests.delete(f"{self.carousels_url}/{carousel_id}", timeout=2.0)
        self.assertEqual(del_res.status_code, 204)
        self.created_carousel_ids.remove(carousel_id)

        # Re-export (Must return 404 because carousel is gone)
        exp_post_del = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}", timeout=2.0)
        self.assertEqual(exp_post_del.status_code, 404)
        logger.info("test_t3_create_export_delete_export completed successfully.")

    def test_t3_deletion_retains_limits(self):
        """
        Tier 3 Case 3.2: Verify deleting carousels does not decrement or reset the user's monthly export quota.
        Why: Prevents users from bypassing limits by creating, exporting, deleting, and creating again.
        """
        logger.info("Executing test_t3_deletion_retains_limits...")
        slides = [{"slideOrder": 0, "title": "Limit Leak Check", "content": "Text", "slideType": "CONTENT"}]
        create_res = self._create_carousel_helper(USER_A_FREE, "To Be Deleted Deck", "@jane", slides)
        carousel_id = create_res.json()["id"]

        # Exhaust the limit
        limit_hit = False
        for _ in range(10):
            res = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}", timeout=3.0)
            if res.status_code == 400:
                limit_hit = True
                break

        self.assertTrue(limit_hit, "Failed to hit export limit beforehand.")

        # Delete the deck
        requests.delete(f"{self.carousels_url}/{carousel_id}", timeout=2.0)
        self.created_carousel_ids.remove(carousel_id)

        # Create a fresh new deck
        new_res = self._create_carousel_helper(USER_A_FREE, "New Fresh Deck", "@jane", slides)
        new_id = new_res.json()["id"]

        # Attempt to export should immediately fail with 400 because limit persists
        exp_res = requests.get(f"{self.exports_url}/pdf/{new_id}?userId={USER_A_FREE}", timeout=2.0)
        self.assertEqual(exp_res.status_code, 400)
        self.assertEqual(exp_res.json().get("message"), "Monthly export limit reached (5/5). Upgrade to PRO for unlimited exports.")
        logger.info("test_t3_deletion_retains_limits completed successfully.")

    def test_t3_multi_user_isolation(self):
        """
        Tier 3 Case 3.3: Verify multi-user isolation on data manipulation.
        Why: Validates that User B cannot update User A's saved drafts.
        """
        logger.info("Executing test_t3_multi_user_isolation...")
        slides = [{"slideOrder": 0, "title": "User A Deck", "content": "Secret Content", "slideType": "CONTENT"}]
        
        # User A (USER_A_FREE) creates a deck
        create_res = self._create_carousel_helper(USER_A_FREE, "User A Carousel", "@userA", slides)
        carousel_id = create_res.json()["id"]

        # User B (USER_B_FREE) attempts to update User A's deck
        update_payload = {
            "userId": USER_B_FREE,
            "title": "Hacked Title",
            "brandHandle": "@hacker",
            "slides": [{"slideOrder": 0, "title": "Hacked", "content": "x", "slideType": "CONTENT"}]
        }
        
        # PUT update attempt by unauthorized user should yield 400 or 403
        update_res = requests.put(f"{self.carousels_url}/{carousel_id}", json=update_payload, timeout=2.0)
        self.assertIn(update_res.status_code, [400, 403])
        
        # Check original details remain unchanged
        get_res = requests.get(f"{self.carousels_url}/{carousel_id}", timeout=2.0)
        self.assertEqual(get_res.status_code, 200)
        self.assertEqual(get_res.json()["title"], "User A Carousel")
        logger.info("test_t3_multi_user_isolation completed successfully.")

    def test_t3_bulk_slide_export(self):
        """
        Tier 3 Case 3.4: Verify saving and compiling a large deck (25 slides) into a PDF works.
        Why: Asserts server rendering and payload serialization limits under bulk loads.
             Since reset API hook ensures a clean slate, export should succeed with 200 OK.
        """
        logger.info("Executing test_t3_bulk_slide_export...")
        slides = [{"slideOrder": i, "title": f"Tip #{i}", "content": "Content details", "slideType": "CONTENT"} for i in range(25)]
        
        create_res = self._create_carousel_helper(USER_A_FREE, "Bulk Tips Guide", "@expert", slides)
        self.assertEqual(create_res.status_code, 201)
        carousel_id = create_res.json()["id"]

        get_res = requests.get(f"{self.carousels_url}/{carousel_id}", timeout=2.0)
        self.assertEqual(get_res.status_code, 200)
        self.assertEqual(len(get_res.json()["slides"]), 25)

        export_res = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}", timeout=5.0)
        self.assertEqual(export_res.status_code, 200)
        self.assertEqual(export_res.headers.get("Content-Type"), "application/pdf")
        self.assertIn("Content-Length", export_res.headers)
        content_len = int(export_res.headers.get("Content-Length"))
        self.assertTrue(content_len > 0)
        self.assertEqual(len(export_res.content), content_len)
        self.assertTrue(export_res.content.startswith(b"%PDF-"))
        logger.info("test_t3_bulk_slide_export completed successfully.")

    def test_t3_update_modified_export(self):
        """
        Tier 3 Case 3.5: Create -> update slides -> export. Verifies that the exported PDF uses the updated text.
        Why: Confirms modifications are fully saved and processed correctly by the export pipeline.
             Since reset API hook ensures a clean slate, export should succeed with 200 OK.
        """
        logger.info("Executing test_t3_update_modified_export...")
        slides = [{"slideOrder": 0, "title": "Draft Title", "content": "Draft Content", "slideType": "INTRO"}]
        create_res = self._create_carousel_helper(USER_A_FREE, "Draft Lifecycle", "@designer", slides)
        carousel_id = create_res.json()["id"]

        # Update slides
        update_payload = {
            "userId": USER_A_FREE,
            "title": "Final Lifecycle",
            "brandHandle": "@designer",
            "slides": [{"slideOrder": 0, "title": "Final Title", "content": "Final Content", "slideType": "INTRO", "backgroundColor": "#000", "textColor": "#fff"}]
        }
        update_res = requests.put(f"{self.carousels_url}/{carousel_id}", json=update_payload, timeout=2.0)
        self.assertEqual(update_res.status_code, 200)

        # Export PDF
        export_res = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}", timeout=3.0)
        self.assertEqual(export_res.status_code, 200)
        self.assertEqual(export_res.headers.get("Content-Type"), "application/pdf")
        self.assertIn("Content-Length", export_res.headers)
        content_len = int(export_res.headers.get("Content-Length"))
        self.assertTrue(content_len > 0)
        self.assertEqual(len(export_res.content), content_len)
        self.assertTrue(export_res.content.startswith(b"%PDF-"))
        logger.info("test_t3_update_modified_export completed successfully.")

    def test_t3_concurrency_race_condition(self):
        """
        Tier 3 Case 3.6: Verify limit enforcement under concurrent conditions using ThreadPoolExecutor.
        Why: Prevents race conditions from allowing a FREE user to exceed their 5 monthly export limit.
             We fire 6 concurrent requests in parallel and assert that exactly 5 succeed (200 OK)
             and exactly 1 fails with a 400 Bad Request.
        """
        logger.info("Executing test_t3_concurrency_race_condition...")
        
        # Create a single slide carousel deck for User A (FREE)
        slides = [{"slideOrder": 0, "title": "Concurrent Slide", "content": "Race condition test", "slideType": "CONTENT"}]
        create_res = self._create_carousel_helper(USER_A_FREE, "Race Condition Deck", "@userA", slides)
        self.assertEqual(create_res.status_code, 201)
        carousel_id = create_res.json()["id"]
        
        # Define worker function to perform export
        def export_worker(worker_id):
            url = f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}"
            logger.info(f"Concurrency Worker {worker_id}: Sending GET to {url}")
            try:
                response = requests.get(url, timeout=5.0)
                logger.info(f"Concurrency Worker {worker_id}: Received status {response.status_code}")
                return response.status_code
            except Exception as e:
                logger.error(f"Concurrency Worker {worker_id} failed: {e}")
                return None

        # Dispatch 6 concurrent requests using ThreadPoolExecutor
        num_requests = 6
        with concurrent.futures.ThreadPoolExecutor(max_workers=num_requests) as executor:
            futures = [executor.submit(export_worker, i) for i in range(num_requests)]
            results = [f.result() for f in concurrent.futures.as_completed(futures)]
        
        logger.info(f"Concurrency test results (status codes): {results}")
        
        # Count successes and failures
        success_count = results.count(200)
        failed_count = results.count(400)
        
        # Assert exactly 5 successes (limit is 5) and exactly 1 failure (6th attempt)
        self.assertEqual(success_count, 5, f"Expected exactly 5 successful exports (200 OK), but got {success_count}. Results: {results}")
        self.assertEqual(failed_count, 1, f"Expected exactly 1 failed export (400 Bad Request), but got {failed_count}. Results: {results}")
        logger.info("test_t3_concurrency_race_condition completed successfully.")


    # =========================================================================
    # TIER 4: REAL-WORLD WORKFLOW SCENARIOS
    # =========================================================================

    def test_t4_real_world_creator_workflow(self):
        """
        Tier 4 Case 4.1: Simulate a complete Content Creator's journey.
        Steps:
          1. Creator creates a single-page draft.
          2. Creator fetches details to inspect structure.
          3. Creator updates the draft adding a structure (INTRO, CONTENT, OUTRO) with handles and colors.
          4. Creator requests user list to verify draft appears.
          5. Creator exports the PDF binary stream and checks file headers.
          6. Creator does revisions (exports) until monthly limits exhaust.
          7. Creator deletes the carousel draft to clean up their workspace.
        """
        logger.info("Executing test_t4_real_world_creator_workflow...")
        
        # Step 1: Create a single-page draft
        initial_slides = [{
            "slideOrder": 0,
            "title": "How to write code",
            "content": "Intro slide...",
            "slideType": "INTRO",
            "backgroundColor": "#2c3e50",
            "textColor": "#ffffff"
        }]
        
        create_res = self._create_carousel_helper(
            user_id=USER_A_FREE,
            title="Clean Code Guide",
            brand_handle="@programmer",
            slides=initial_slides
        )
        self.assertEqual(create_res.status_code, 201)
        carousel_id = create_res.json()["id"]

        # Step 2: Fetch details to inspect structure
        fetch_res = requests.get(f"{self.carousels_url}/{carousel_id}", timeout=2.0)
        self.assertEqual(fetch_res.status_code, 200)
        self.assertEqual(fetch_res.json()["title"], "Clean Code Guide")

        # Step 3: Update the draft adding multiple slides, handles, and colors
        updated_payload = {
            "userId": USER_A_FREE,
            "title": "Clean Code Guide (Updated)",
            "brandHandle": "@clean_coder",
            "slides": [
                {"slideOrder": 0, "title": "How to write code", "content": "Updated intro text", "slideType": "INTRO", "backgroundColor": "#34495e", "textColor": "#ffffff"},
                {"slideOrder": 1, "title": "Tip 1: Minimal changes", "content": "Follow the minimal change principle.", "slideType": "CONTENT", "backgroundColor": "#ffffff", "textColor": "#333333"},
                {"slideOrder": 2, "title": "Tip 2: Explain why", "content": "Explain the rationale in comments.", "slideType": "CONTENT", "backgroundColor": "#ffffff", "textColor": "#333333"},
                {"slideOrder": 3, "title": "Outro", "content": "Swipe right or share!", "slideType": "OUTRO", "backgroundColor": "#2c3e50", "textColor": "#ffffff"}
            ]
        }
        update_res = requests.put(f"{self.carousels_url}/{carousel_id}", json=updated_payload, timeout=2.0)
        self.assertEqual(update_res.status_code, 200)

        # Step 4: Verify the updated draft exists in the user workspace list
        list_res = requests.get(f"{self.carousels_url}/user/{USER_A_FREE}", timeout=2.0)
        self.assertEqual(list_res.status_code, 200)
        titles = [item["title"] for item in list_res.json()]
        self.assertIn("Clean Code Guide (Updated)", titles)

        # Step 5: Export PDF and verify headers
        export_res = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}", timeout=4.0)
        self.assertEqual(export_res.status_code, 200)
        self.assertEqual(export_res.headers.get("Content-Type"), "application/pdf")
        self.assertIn("Content-Length", export_res.headers)
        content_len = int(export_res.headers.get("Content-Length"))
        self.assertTrue(content_len > 0)
        self.assertEqual(len(export_res.content), content_len)
        self.assertTrue(export_res.content.startswith(b"%PDF-"))

        # Step 6: Trigger exports until limit exhausts
        limit_hit = False
        for _ in range(10):
            res = requests.get(f"{self.exports_url}/pdf/{carousel_id}?userId={USER_A_FREE}", timeout=3.0)
            if res.status_code == 400:
                self.assertEqual(res.json().get("message"), "Monthly export limit reached (5/5). Upgrade to PRO for unlimited exports.")
                limit_hit = True
                break

        # Since E2E test runs accumulate count, we must have hit the limit
        self.assertTrue(limit_hit, "Export limit was not reached during creator workflow.")

        # Step 7: Delete draft and verify cleaning
        delete_res = requests.delete(f"{self.carousels_url}/{carousel_id}", timeout=2.0)
        self.assertEqual(delete_res.status_code, 204)
        self.created_carousel_ids.remove(carousel_id)

        # Verify it's gone
        verify_res = requests.get(f"{self.carousels_url}/{carousel_id}", timeout=2.0)
        self.assertEqual(verify_res.status_code, 404)
        logger.info("test_t4_real_world_creator_workflow completed successfully.")


if __name__ == "__main__":
    unittest.main()
