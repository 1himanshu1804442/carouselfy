package com.example.carouselfy.service;

import java.util.UUID;

/**
 * Service interface for exporting Carousels.
 */
public interface ExportService {
    byte[] exportPdf(UUID carouselId, UUID userId);
}
