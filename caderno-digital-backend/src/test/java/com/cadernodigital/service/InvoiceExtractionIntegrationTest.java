package com.cadernodigital.service;

import com.cadernodigital.dto.admin.ExtractedInvoiceItemResponse;
import com.cadernodigital.dto.admin.ExtractedInvoiceResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.mock.web.MockMultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;

@EnabledIfSystemProperty(named = "runGeminiIntegration", matches = "true")
class InvoiceExtractionIntegrationTest {

    @Test
    void extractsAllThreeDanfeImages() throws IOException {
        String apiKey = resolveApiKey();
        assertNotNull(apiKey, "GEMINI_API_KEY must be set in env or .env");

        InvoiceExtractionService service = new InvoiceExtractionService(
                apiKey,
                "gemini-2.5-flash",
                "gemini-2.5-flash-lite",
                new ObjectMapper()
        );

        List<String> files = List.of(
                "WhatsApp Image 2026-12-08 at 20.13.32.jpeg",
                "WhatsApp Image 2026-12-08 at 20.13.49.jpeg",
                "WhatsApp Image 2026-12-08 at 20.14.02.jpeg"
        );

        for (String fileName : files) {
            Path path = Path.of("src/test/resources/danfe", fileName);
            byte[] bytes = Files.readAllBytes(path);
            MockMultipartFile multipart = new MockMultipartFile("file", fileName, "image/jpeg", bytes);

            ExtractedInvoiceResponse result = service.extractFromFile(multipart);
            assertNotNull(result);
            assertFalse(result.items().isEmpty(), "Expected items in " + fileName);

            BigDecimal sumItems = result.items().stream()
                    .map(i -> i.resellerUnitPrice().multiply(BigDecimal.valueOf(i.quantity())))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            System.out.println("=== " + fileName + " ===");
            System.out.println("orderNumber=" + result.orderNumber()
                    + " | orderDate=" + result.orderDate()
                    + " | totalInvoiceAmount=" + result.totalInvoiceAmount()
                    + " | itemsCount=" + result.items().size()
                    + " | sumItems=" + sumItems);
            for (ExtractedInvoiceItemResponse item : result.items()) {
                System.out.printf("  - [%s] %s | qty=%d | resellerUnit=%s%n",
                        item.productCode(), item.productName(), item.quantity(), item.resellerUnitPrice());
            }
        }
    }

    private String resolveApiKey() throws IOException {
        String envKey = System.getenv("GEMINI_API_KEY");
        if (envKey != null && !envKey.isBlank()) {
            return envKey.trim();
        }
        Path dotenv = Path.of(".env");
        if (Files.exists(dotenv)) {
            for (String line : Files.readAllLines(dotenv)) {
                String trimmed = line.trim();
                if (trimmed.startsWith("GEMINI_API_KEY=")) {
                    String val = trimmed.substring("GEMINI_API_KEY=".length()).trim();
                    if ((val.startsWith("\"") && val.endsWith("\"")) || (val.startsWith("'") && val.endsWith("'"))) {
                        val = val.substring(1, val.length() - 1);
                    }
                    if (!val.isBlank()) {
                        return val;
                    }
                }
            }
        }
        return null;
    }
}
