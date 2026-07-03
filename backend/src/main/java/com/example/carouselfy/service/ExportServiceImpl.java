package com.example.carouselfy.service;

import com.example.carouselfy.entity.Carousel;
import com.example.carouselfy.entity.ExportLog;
import com.example.carouselfy.entity.User;
import com.example.carouselfy.exception.BusinessException;
import com.example.carouselfy.exception.ResourceNotFoundException;
import com.example.carouselfy.repository.CarouselRepository;
import com.example.carouselfy.repository.ExportLogRepository;
import com.example.carouselfy.repository.UserRepository;
import com.example.carouselfy.util.PdfGenerator;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.OffsetDateTime;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Implementation of ExportService that handles validation, export log auditing,
 * user-level locking for thread safety, and PDF generation.
 */
@Service
@Slf4j
public class ExportServiceImpl implements ExportService {

    private final UserRepository userRepository;
    private final CarouselRepository carouselRepository;
    private final ExportLogRepository exportLogRepository;
    private final PdfGenerator pdfGenerator;
    private final TransactionTemplate transactionTemplate;

    // Thread-safe map to hold locks on a per-user basis
    private final ConcurrentHashMap<UUID, Object> userLocks = new ConcurrentHashMap<>();

    public ExportServiceImpl(UserRepository userRepository,
                             CarouselRepository carouselRepository,
                             ExportLogRepository exportLogRepository,
                             PdfGenerator pdfGenerator,
                             PlatformTransactionManager transactionManager) {
        this.userRepository = userRepository;
        this.carouselRepository = carouselRepository;
        this.exportLogRepository = exportLogRepository;
        this.pdfGenerator = pdfGenerator;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Override
    public byte[] exportPdf(UUID carouselId, UUID userId) {
        log.info("Request to export PDF for carousel ID: {} by user ID: {}", carouselId, userId);

        // Retrieve or create a lock for this specific user
        Object lock = userLocks.computeIfAbsent(userId, k -> new Object());

        synchronized (lock) {
            log.debug("Acquired lock for user ID: {}", userId);
            // Execute validation and logging in a transaction that commits before releasing the lock
            return transactionTemplate.execute(status -> {
                User user = userRepository.findById(userId)
                        .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + userId));

                Carousel carousel = carouselRepository.findById(carouselId)
                        .orElseThrow(() -> new ResourceNotFoundException("Carousel not found with ID: " + carouselId));

                // Ownership validation: check if carousel belongs to user
                if (!carousel.getUser().getId().equals(userId)) {
                    log.error("Authorization check failed: Carousel user is {}, requesting user is {}", 
                            carousel.getUser().getId(), userId);
                    throw new BusinessException("You are not authorized to export this carousel.");
                }

                // Content validation: check if slides are empty
                if (carousel.getSlides() == null || carousel.getSlides().isEmpty()) {
                    log.error("Export validation failed: Carousel has no slides.");
                    throw new BusinessException("Cannot export a empty carousel deck.");
                }

                // Tier validation: check if free user reached the monthly limit (5 exports)
                if ("FREE".equals(user.getTier())) {
                    OffsetDateTime startOfMonth = OffsetDateTime.now()
                            .withDayOfMonth(1)
                            .withHour(0)
                            .withMinute(0)
                            .withSecond(0)
                            .withNano(0);
                    
                    long count = exportLogRepository.countByUserIdAndExportedAtGreaterThanEqual(userId, startOfMonth);
                    log.info("Free user {} has exported {} times this month", userId, count);
                    
                    if (count >= 5) {
                        log.warn("Free user {} reached monthly export limit (5/5)", userId);
                        throw new BusinessException("Monthly export limit reached (5/5). Upgrade to PRO for unlimited exports.");
                    }
                }

                // Log the export action
                ExportLog exportLog = ExportLog.builder()
                        .user(user)
                        .carousel(carousel)
                        .exportedAt(OffsetDateTime.now())
                        .build();
                exportLogRepository.save(exportLog);
                log.info("Recorded export log for user: {}, carousel: {}", userId, carouselId);

                // Generate PDF bytes
                return pdfGenerator.generatePdf(carousel);
            });
        }
    }
}
