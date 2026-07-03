## 2026-07-02T18:05:30Z
You are the Worker for Milestone 2: Backend Code.
Your working directory is: C:\Users\hy180\Desktop\money_maker_poc\.agents\teamwork_preview_worker_m2
Your task is to implement the complete Spring Boot backend layers based on the PROJECT.md specification and E2E test requirements (tests/test_carousel.py).

Write all the Java classes under `C:\Users\hy180\Desktop\money_maker_poc\backend\src\main\java\com\example\carouselfy\`:
1. `CarouselfyApplication.java` (Main class annotated with `@SpringBootApplication` and main method).
2. Entity classes in `entity/`:
   - `User.java`: fields `id` (UUID), `email` (String), `tier` (String - FREE/PRO). Add getter/setter/builder/constructors.
   - `Carousel.java`: fields `id` (UUID), `user` (ManyToOne User), `title` (String), `brandHandle` (String), `slides` (OneToMany Slide, order by slideOrder).
   - `Slide.java`: fields `id` (UUID), `carousel` (ManyToOne Carousel), `slideOrder` (Integer), `title` (String), `content` (String), `slideType` (String - INTRO/CONTENT/OUTRO), `backgroundColor` (String), `textColor` (String).
   - `ExportLog.java`: fields `id` (UUID), `user` (ManyToOne User), `carousel` (ManyToOne Carousel), `exportedAt` (OffsetDateTime).
3. Repository interfaces in `repository/`:
   - `UserRepository.java`
   - `CarouselRepository.java` (needs `List<Carousel> findByUserId(UUID userId)`)
   - `SlideRepository.java`
   - `ExportLogRepository.java` (needs `long countByUserIdAndExportedAtGreaterThanEqual(UUID userId, OffsetDateTime startOfMonth)`)
4. Exception classes in `exception/`:
   - `BusinessException.java` (extends RuntimeException)
   - `ResourceNotFoundException.java` (extends RuntimeException)
   - `GlobalExceptionHandler.java` (annotated with `@ControllerAdvice`, maps exception to correct status code: ResourceNotFoundException -> 404, BusinessException -> 400. Returns a JSON map/DTO containing the field `message` to match expected test messages).
5. DTO classes in `dto/`:
   - `SlideDto.java`
   - `CarouselRequestDto.java` (annotated with JSR-380 validation, e.g. `@NotBlank` on title, `@NotNull` on userId)
   - `CarouselResponseDto.java`
6. Service interfaces and implementations in `service/`:
   - `CarouselService.java` & `CarouselServiceImpl.java`
     - Save draft: check if user exists (throw 404 if not found). Create carousel with a new UUID and associate slides.
     - Update draft: check if carousel exists (throw 404 if not found). Verify that requested userId owns the carousel (throw BusinessException if not, return 400/403). Remove existing slides, save new slide set.
     - Get draft by ID: throw 404 if not found.
     - Get drafts by User ID: return list of response DTOs.
     - Delete draft by ID: throw 404 if not found.
   - `ExportService.java` & `ExportServiceImpl.java`
     - `exportPdf(UUID carouselId, UUID userId)`:
       - User checked (404).
       - Carousel checked (404).
       - Ownership validation: check if carousel belongs to user (throw BusinessException "You are not authorized to export this carousel." if not).
       - Content validation: check if slides are empty (throw BusinessException "Cannot export a empty carousel deck." if so).
       - Tier validation: if user tier is FREE, get current month's start timestamp (e.g. OffsetDateTime.now().withDayOfMonth(1)...), count logs. If count >= 5, throw BusinessException "Monthly export limit reached (5/5). Upgrade to PRO for unlimited exports."
       - Use locking (synchronized block by userId Lock object or similar) to ensure thread-safety against concurrency race conditions.
       - Insert ExportLog.
       - Generate and return PDF bytes.
7. Utility PDF compiler class in `util/PdfGenerator.java` using OpenPDF:
   - Compile slide decks into standard vertical PDF format. Configure page size as portrait custom Rectangle 4:5 aspect ratio (e.g., width 432f, height 540f).
   - Iterate slides. Draw title, body, and brandHandle on each page. Use colors background and text.
   - Gracefully handle potential UTF-8/Unicode exceptions, or use Helvetica font. Ensure it doesn't crash on standard unicode accents.
8. REST Controllers in `controller/`:
   - `CarouselController.java`:
     - `POST /api/carousels`: Sync draft. Return 201.
     - `PUT /api/carousels/{id}`: Update draft. Return 200.
     - `GET /api/carousels/{id}`: Single draft. Return 200.
     - `GET /api/carousels/user/{userId}`: List user drafts. Return 200.
     - `DELETE /api/carousels/{id}`: Delete draft. Return 204.
   - `ExportController.java`:
     - `GET /api/exports/pdf/{carouselId}?userId={userId}`: Retrieve PDF binary download stream. Return 200 with headers Content-Type: `application/pdf`, Content-Disposition: `attachment; filename="carousel_{carouselId}.pdf"`.
   - `TestController.java`:
     - `POST /api/test/reset`: Truncate tables (`export_logs`, `slides`, `carousels`, `users`) and re-seed User A, User B, User C.

Write complete, functional code without any placeholders or TODOs. Include verbose logging.
Verify that the code compiles by running `mvn clean compile` in the `backend/` directory. If there are compilation issues, fix them until the build passes.
Write a handoff report at C:\Users\hy180\Desktop\money_maker_poc\.agents\teamwork_preview_worker_m2\handoff.md detailing the files implemented and compilation status.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

When done, message your parent with a link to your handoff.md.
