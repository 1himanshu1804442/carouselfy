package com.example.carouselfy.util;

import com.example.carouselfy.entity.Carousel;
import com.example.carouselfy.entity.Slide;
import com.lowagie.text.*;
import com.lowagie.text.pdf.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.util.List;

/**
 * Utility class to compile slide decks into standard vertical PDF formats using OpenPDF.
 */
@Component
@Slf4j
public class PdfGenerator {

    public byte[] generatePdf(Carousel carousel) {
        log.info("Generating PDF for carousel ID: {}", carousel.getId());
        List<Slide> slides = carousel.getSlides();

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            // Aspect ratio 4:5 -> width 432f, height 540f
            Rectangle pageSize = new Rectangle(432f, 540f);
            Document document = new Document(pageSize, 36f, 36f, 36f, 36f);

            PdfWriter writer = PdfWriter.getInstance(document, baos);
            document.open();

            for (int i = 0; i < slides.size(); i++) {
                Slide slide = slides.get(i);

                // Add new page for each slide except the first one
                if (i > 0) {
                    document.newPage();
                }

                // Draw background color
                Color bgColor = parseColor(slide.getBackgroundColor(), Color.WHITE);
                PdfContentByte canvas = writer.getDirectContentUnder();
                canvas.saveState();
                canvas.setColorFill(bgColor);
                canvas.rectangle(0, 0, 432f, 540f);
                canvas.fill();
                canvas.restoreState();

                // Setup fonts with slide text color
                Color textColor = parseColor(slide.getTextColor(), Color.BLACK);

                // Parse Brand Config for font family mapping
                String fontBase = "arial"; // Default to Arial for sans-serif
                if (carousel.getBrandConfig() != null && !carousel.getBrandConfig().isEmpty()) {
                    if (carousel.getBrandConfig().contains("Georgia") || carousel.getBrandConfig().contains("serif")) {
                        fontBase = "georgia";
                    } else if (carousel.getBrandConfig().contains("Courier") || carousel.getBrandConfig().contains("monospace")) {
                        fontBase = "cour";
                    }
                }

                BaseFont bfNormal = getBaseFont(fontBase + ".ttf");
                // Actual font filenames in resources/fonts are arialbd.ttf, courbd.ttf, and georgiab.ttf
                String boldSuffix = fontBase.equals("georgia") ? "b.ttf" : "bd.ttf";
                BaseFont bfBold = getBaseFont(fontBase + boldSuffix);
                BaseFont bfItalic = getBaseFont(fontBase + "i.ttf");
                
                // Fallback if bold/italic not found
                if (bfBold == null) bfBold = bfNormal;
                if (bfItalic == null) bfItalic = bfNormal;

                Font titleFont = new Font(bfBold != null ? bfBold : bfNormal, 24f, Font.NORMAL, textColor);
                Font contentFont = new Font(bfNormal, 16f, Font.NORMAL, textColor);
                Font brandFont = new Font(bfItalic != null ? bfItalic : bfNormal, 12f, Font.NORMAL, textColor);

                // Build layout using a PdfPTable to align top, center, and bottom components
                PdfPTable mainTable = new PdfPTable(1);
                mainTable.setWidthPercentage(100);
                mainTable.setTotalWidth(360f); // 432 - 72 (margins)
                mainTable.setLockedWidth(true);

                // Top: Title
                PdfPCell titleCell = new PdfPCell();
                titleCell.setBorder(Rectangle.NO_BORDER);
                titleCell.setMinimumHeight(100f);
                titleCell.setVerticalAlignment(Element.ALIGN_TOP);
                Paragraph titlePara = new Paragraph(slide.getTitle() != null ? slide.getTitle() : "", titleFont);
                titlePara.setAlignment(Element.ALIGN_CENTER);
                titleCell.addElement(titlePara);
                mainTable.addCell(titleCell);

                // Middle: Content
                PdfPCell contentCell = new PdfPCell();
                contentCell.setBorder(Rectangle.NO_BORDER);
                contentCell.setMinimumHeight(280f);
                contentCell.setVerticalAlignment(Element.ALIGN_MIDDLE);
                Paragraph contentPara = new Paragraph(slide.getContent() != null ? slide.getContent() : "", contentFont);
                contentPara.setAlignment(Element.ALIGN_CENTER);
                contentCell.addElement(contentPara);
                mainTable.addCell(contentCell);

                // Bottom: Brand Handle
                PdfPCell brandCell = new PdfPCell();
                brandCell.setBorder(Rectangle.NO_BORDER);
                brandCell.setMinimumHeight(50f);
                brandCell.setVerticalAlignment(Element.ALIGN_BOTTOM);
                Paragraph brandPara = new Paragraph(carousel.getBrandHandle() != null ? carousel.getBrandHandle() : "", brandFont);
                brandPara.setAlignment(Element.ALIGN_CENTER);
                brandCell.addElement(brandPara);
                mainTable.addCell(brandCell);

                document.add(mainTable);
            }

            document.close();
            log.info("PDF generated successfully, size: {} bytes", baos.size());
            return baos.toByteArray();
        } catch (Exception e) {
            log.error("Error generating PDF: ", e);
            throw new RuntimeException("Error generating PDF: " + e.getMessage(), e);
        }
    }

    private Color parseColor(String hex, Color defaultColor) {
        if (hex == null || hex.trim().isEmpty()) {
            return defaultColor;
        }
        String cleanHex = hex.trim();
        try {
            return Color.decode(cleanHex);
        } catch (NumberFormatException e) {
            // Try adding '#' if missing
            if (!cleanHex.startsWith("#")) {
                try {
                    return Color.decode("#" + cleanHex);
                } catch (Exception ex) {
                    // Ignore
                }
            }
            log.warn("Invalid color format: '{}', using default", hex);
            return defaultColor;
        }
    }

    private BaseFont getBaseFont(String fontFileName) {
        try (java.io.InputStream is = getClass().getResourceAsStream("/fonts/" + fontFileName)) {
            if (is == null) {
                log.warn("Font file not found in resources: {}", fontFileName);
                return null; // fallback to default
            }
            byte[] bytes = is.readAllBytes();
            return BaseFont.createFont(fontFileName, BaseFont.IDENTITY_H, BaseFont.EMBEDDED, true, bytes, null);
        } catch (Exception e) {
            log.warn("Failed to load font " + fontFileName, e);
            return null;
        }
    }
}
