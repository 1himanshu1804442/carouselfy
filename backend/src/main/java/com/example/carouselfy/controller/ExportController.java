package com.example.carouselfy.controller;

import com.example.carouselfy.service.ExportService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/**
 * REST Controller for exporting Carousel drafts as PDF.
 */
@RestController
@RequestMapping("/api/exports")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
@Slf4j
public class ExportController {

    private final ExportService exportService;

    @GetMapping("/pdf/{carouselId}")
    public ResponseEntity<byte[]> exportPdf(
            @PathVariable UUID carouselId,
            @RequestParam(name = "userId") UUID userId) {
        
        log.info("Received request to export PDF for carousel ID: {} for user: {}", carouselId, userId);
        byte[] pdfBytes = exportService.exportPdf(carouselId, userId);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentLength(pdfBytes.length);
        // Explicitly set the attachment header to match the E2E expectations exactly
        headers.add("Content-Disposition", "attachment; filename=\"carousel_" + carouselId + ".pdf\"");

        return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
    }
}
