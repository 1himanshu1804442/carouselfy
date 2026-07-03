package com.example.carouselfy.repository;

import com.example.carouselfy.entity.ExportLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Repository interface for ExportLog entities.
 */
@Repository
public interface ExportLogRepository extends JpaRepository<ExportLog, UUID> {
    long countByUserIdAndExportedAtGreaterThanEqual(UUID userId, OffsetDateTime startOfMonth);
}
