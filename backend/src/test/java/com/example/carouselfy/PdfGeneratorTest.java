package com.example.carouselfy;

import com.example.carouselfy.entity.Carousel;
import com.example.carouselfy.entity.Slide;
import com.example.carouselfy.util.PdfGenerator;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Unit tests for PdfGenerator covering all bundled font families (including bold font mapping),
 * Unicode content, and custom hex color handling.
 */
class PdfGeneratorTest {

    private final PdfGenerator pdfGenerator = new PdfGenerator();

    private Carousel buildSampleCarousel(String brandConfig) {
        Slide intro = Slide.builder()
                .id(UUID.randomUUID())
                .slideOrder(0)
                .title("Welcome to Carouselfy")
                .content("Generate clean vertical LinkedIn & Instagram PDF decks.")
                .slideType("INTRO")
                .backgroundColor("#0f172a")
                .textColor("#f8fafc")
                .build();

        Slide outro = Slide.builder()
                .id(UUID.randomUUID())
                .slideOrder(1)
                .title("Café & Résumé Tips")
                .content("Supports UTF-8 accents and fallback colors gracefully.")
                .slideType("OUTRO")
                .backgroundColor("invalid-hex")
                .textColor("111827")
                .build();

        return Carousel.builder()
                .id(UUID.randomUUID())
                .title("Sample Deck")
                .brandHandle("@carouselfy")
                .brandConfig(brandConfig)
                .slides(List.of(intro, outro))
                .build();
    }

    @Test
    void generatesValidPdfForAllBundledFontFamilies() {
        List<String> configs = List.of(
                "{\"fontFamily\":\"Arial, sans-serif\"}",
                "{\"fontFamily\":\"Georgia, serif\"}",
                "{\"fontFamily\":\"Courier New, monospace\"}"
        );

        for (String config : configs) {
            byte[] pdfBytes = pdfGenerator.generatePdf(buildSampleCarousel(config));
            assertTrue(pdfBytes.length > 500, "Expected non-empty PDF bytes for config: " + config);
            String header = new String(pdfBytes, 0, 5, StandardCharsets.US_ASCII);
            assertTrue(header.startsWith("%PDF-"), "Expected valid PDF header for config: " + config);
        }
    }
}
