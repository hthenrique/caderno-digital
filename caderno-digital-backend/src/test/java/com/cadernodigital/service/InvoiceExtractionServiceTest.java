package com.cadernodigital.service;

import com.cadernodigital.dto.admin.ExtractedInvoiceResponse;
import com.cadernodigital.exception.BusinessException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withBadRequest;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServiceUnavailable;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class InvoiceExtractionServiceTest {

    private static final String VALID_GEMINI_BODY = """
            {
              "candidates": [
                {
                  "content": {
                    "parts": [
                      {
                        "text": "{\\"orderNumber\\": \\"12345\\", \\"orderDate\\": \\"2026-12-08\\", \\"totalInvoiceAmount\\": 50.00, \\"items\\": [{\\"productCode\\": \\"P1\\", \\"productName\\": \\"Perfume\\", \\"quantity\\": 1, \\"unitPrice\\": 50.00}]}"
                      }
                    ]
                  }
                }
              ]
            }
            """;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void retriesSameModelOn503AndSucceeds() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=test-key"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withServiceUnavailable());
        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=test-key"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess(VALID_GEMINI_BODY, MediaType.APPLICATION_JSON));

        InvoiceExtractionService service = new InvoiceExtractionService(
                "test-key", "gemini-2.5-flash", "gemini-2.5-flash-lite", objectMapper, builder.build(), ms -> {}
        );

        ExtractedInvoiceResponse response = service.extractFromFile(sampleImage());
        assertEquals("12345", response.orderNumber());
        assertEquals(1, response.items().size());
        server.verify();
    }

    @Test
    void fallsBackToSecondaryModelWhenPrimaryKeepsReturning503() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=test-key"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withServiceUnavailable());
        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=test-key"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withServiceUnavailable());
        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=test-key"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess(VALID_GEMINI_BODY, MediaType.APPLICATION_JSON));

        InvoiceExtractionService service = new InvoiceExtractionService(
                "test-key", "gemini-2.5-flash", "gemini-2.5-flash-lite", objectMapper, builder.build(), ms -> {}
        );

        ExtractedInvoiceResponse response = service.extractFromFile(sampleImage());
        assertEquals("12345", response.orderNumber());
        server.verify();
    }

    @Test
    void doesNotRetryOnNonRetryable400() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=test-key"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withBadRequest());

        InvoiceExtractionService service = new InvoiceExtractionService(
                "test-key", "gemini-2.5-flash", "gemini-2.5-flash-lite", objectMapper, builder.build(), ms -> {}
        );

        BusinessException ex = assertThrows(BusinessException.class, () -> service.extractFromFile(sampleImage()));
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
        server.verify();
    }

    @Test
    void throwsBadGatewayWhenAllAttemptsFailWith503() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=test-key"))
                .andRespond(withServiceUnavailable());
        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=test-key"))
                .andRespond(withServiceUnavailable());
        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=test-key"))
                .andRespond(withServiceUnavailable());
        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=test-key"))
                .andRespond(withServiceUnavailable());

        InvoiceExtractionService service = new InvoiceExtractionService(
                "test-key", "gemini-2.5-flash", "gemini-2.5-flash-lite", objectMapper, builder.build(), ms -> {}
        );

        BusinessException ex = assertThrows(BusinessException.class, () -> service.extractFromFile(sampleImage()));
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
        server.verify();
    }

    @Test
    void extractsShortCodeNextToProductNameInsteadOfCodProd() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        String body = """
                {
                  "candidates": [
                    {
                      "content": {
                        "parts": [
                          {
                            "text": "{\\"orderNumber\\": \\"046873874\\", \\"orderDate\\": \\"2026-11-23\\", \\"totalInvoiceAmount\\": 12.29, \\"items\\": [{\\"productCode\\": \\"00000000050374194\\", \\"productName\\": \\"*2829-TODODIA SAB BARRA MACADAMIA 5X90G\\", \\"quantity\\": 1, \\"unitPrice\\": 12.29}]}"
                          }
                        ]
                      }
                    }
                  ]
                }
                """;

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=test-key"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess(body, MediaType.APPLICATION_JSON));

        InvoiceExtractionService service = new InvoiceExtractionService(
                "test-key", "gemini-2.5-flash", "gemini-2.5-flash-lite", objectMapper, builder.build(), ms -> {}
        );

        ExtractedInvoiceResponse response = service.extractFromFile(sampleImage());
        assertEquals(1, response.items().size());
        assertEquals("2829", response.items().get(0).productCode());
        assertEquals("TODODIA SAB BARRA MACADAMIA 5X90G", response.items().get(0).productName());
        assertEquals(new java.math.BigDecimal("12.29"), response.items().get(0).resellerUnitPrice());
        org.junit.jupiter.api.Assertions.assertNull(response.items().get(0).unitPrice());
        server.verify();
    }

    private MockMultipartFile sampleImage() {
        return new MockMultipartFile("file", "nota.jpg", "image/jpeg", new byte[]{1, 2, 3});
    }
}
