package com.cadernodigital.service;

import com.cadernodigital.dto.admin.ExtractedInvoiceItemResponse;
import com.cadernodigital.dto.admin.ExtractedInvoiceResponse;
import com.cadernodigital.exception.BusinessException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;

@Service
public class InvoiceExtractionService {

    private static final Logger log = LoggerFactory.getLogger(InvoiceExtractionService.class);
    private static final String GEMINI_URL_TEMPLATE =
            "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}";

    private static final String EXTRACTION_PROMPT = """
            Analise esta nota fiscal ou espelho de pedido de fornecedora de cosméticos (ex: Natura, Avon, O Boticário, Eudora).
            Extraia os dados em JSON estritamente no formato abaixo, sem texto adicional:
            {
              "orderNumber": "string ou null (número do pedido ou da nota fiscal)",
              "orderDate": "YYYY-MM-DD ou null (data de emissão/pedido)",
              "totalInvoiceAmount": 0.00 (número decimal com o valor total da nota/boleto, ou null),
              "items": [
                {
                  "productCode": "string ou null (código/SKU do produto, se houver)",
                  "productName": "string (descrição/nome do produto)",
                  "quantity": 1 (inteiro >= 1),
                  "unitPrice": 0.00 (valor unitário do produto em decimal > 0)
                }
              ]
            }
            Regras:
            - Ignore linhas de frete, descontos globais ou totais na lista de items; liste apenas os produtos.
            - Se a nota mostrar apenas o valor total do item e a quantidade, calcule unitPrice = totalItem / quantity.
            - Use ponto como separador decimal.
            """;

    private final String apiKey;
    private final String model;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;

    public InvoiceExtractionService(
            @Value("${app.gemini.api-key:}") String apiKey,
            @Value("${app.gemini.model:gemini-2.5-flash}") String model,
            ObjectMapper objectMapper
    ) {
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.model = model != null && !model.isBlank() ? model.trim() : "gemini-2.5-flash";
        this.objectMapper = objectMapper;
        this.restClient = RestClient.create();
    }

    public ExtractedInvoiceResponse extractFromFile(MultipartFile file) {
        if (apiKey.isBlank()) {
            throw new BusinessException(
                    "Chave da API Gemini (GEMINI_API_KEY) não configurada no servidor.",
                    HttpStatus.SERVICE_UNAVAILABLE
            );
        }
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Envie uma imagem ou PDF da nota fiscal.", HttpStatus.BAD_REQUEST);
        }

        String mimeType = resolveMimeType(file);
        String base64Data;
        try {
            base64Data = Base64.getEncoder().encodeToString(file.getBytes());
        } catch (IOException ex) {
            throw new BusinessException("Não foi possível ler o arquivo enviado.", HttpStatus.BAD_REQUEST);
        }

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(
                        Map.of(
                                "parts", List.of(
                                        Map.of("text", EXTRACTION_PROMPT),
                                        Map.of("inline_data", Map.of(
                                                "mime_type", mimeType,
                                                "data", base64Data
                                        ))
                                )
                        )
                ),
                "generationConfig", Map.of(
                        "temperature", 0.1,
                        "responseMimeType", "application/json"
                )
        );

        String rawResponse;
        try {
            rawResponse = restClient.post()
                    .uri(GEMINI_URL_TEMPLATE, model, apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(String.class);
        } catch (RestClientResponseException ex) {
            log.warn("Erro na API Gemini (status {}): {}", ex.getStatusCode(), ex.getResponseBodyAsString());
            throw new BusinessException(
                    "Falha ao processar a nota fiscal na API Gemini (status " + ex.getStatusCode().value() + ").",
                    HttpStatus.BAD_GATEWAY
            );
        } catch (Exception ex) {
            log.error("Erro ao chamar API Gemini", ex);
            throw new BusinessException("Não foi possível conectar ao serviço de leitura da nota.", HttpStatus.BAD_GATEWAY);
        }

        return parseGeminiResponse(rawResponse);
    }

    private String resolveMimeType(MultipartFile file) {
        String contentType = file.getContentType();
        if (contentType != null && (contentType.startsWith("image/") || contentType.equalsIgnoreCase("application/pdf"))) {
            return contentType;
        }
        String name = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        if (name.endsWith(".pdf")) return "application/pdf";
        if (name.endsWith(".png")) return "image/png";
        if (name.endsWith(".webp")) return "image/webp";
        if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
        throw new BusinessException("Formato não suportado. Envie uma imagem (JPG, PNG, WEBP) ou PDF.", HttpStatus.BAD_REQUEST);
    }

    private ExtractedInvoiceResponse parseGeminiResponse(String rawResponse) {
        try {
            JsonNode root = objectMapper.readTree(rawResponse);
            JsonNode textNode = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
            if (textNode.isMissingNode() || textNode.asText().isBlank()) {
                throw new BusinessException("A IA não retornou dados legíveis da nota fiscal.", HttpStatus.UNPROCESSABLE_ENTITY);
            }

            String jsonText = stripMarkdownFences(textNode.asText());
            JsonNode payload = objectMapper.readTree(jsonText);

            String orderNumber = textOrNull(payload.get("orderNumber"));
            LocalDate orderDate = parseDateOrNull(textOrNull(payload.get("orderDate")));
            BigDecimal totalInvoiceAmount = parsePositiveDecimalOrNull(payload.get("totalInvoiceAmount"));

            List<ExtractedInvoiceItemResponse> items = new ArrayList<>();
            JsonNode itemsNode = payload.get("items");
            if (itemsNode != null && itemsNode.isArray()) {
                for (JsonNode itemNode : itemsNode) {
                    String productName = textOrNull(itemNode.get("productName"));
                    if (productName == null) continue;

                    String productCode = textOrNull(itemNode.get("productCode"));
                    int quantity = Math.max(1, itemNode.path("quantity").asInt(1));
                    BigDecimal unitPrice = parsePositiveDecimalOrNull(itemNode.get("unitPrice"));
                    if (unitPrice == null) {
                        unitPrice = BigDecimal.ZERO;
                    }
                    items.add(new ExtractedInvoiceItemResponse(productCode, productName, quantity, unitPrice));
                }
            }

            return new ExtractedInvoiceResponse(orderNumber, orderDate, totalInvoiceAmount, items);
        } catch (BusinessException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("Falha ao interpretar JSON retornado pelo Gemini", ex);
            throw new BusinessException("Não foi possível interpretar os itens da nota fiscal.", HttpStatus.UNPROCESSABLE_ENTITY);
        }
    }

    private String stripMarkdownFences(String text) {
        String trimmed = text.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline > 0) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3);
            }
        }
        return trimmed.trim();
    }

    private String textOrNull(JsonNode node) {
        if (node == null || node.isNull()) return null;
        String val = node.asText("").trim();
        return val.isEmpty() || "null".equalsIgnoreCase(val) ? null : val;
    }

    private LocalDate parseDateOrNull(String value) {
        if (value == null) return null;
        try {
            return LocalDate.parse(value);
        } catch (Exception ignored) {
            return null;
        }
    }

    private BigDecimal parsePositiveDecimalOrNull(JsonNode node) {
        if (node == null || node.isNull()) return null;
        try {
            BigDecimal val = node.isNumber()
                    ? node.decimalValue()
                    : new BigDecimal(node.asText().replace(",", ".").trim());
            if (val.compareTo(BigDecimal.ZERO) <= 0) return null;
            return val.setScale(2, RoundingMode.HALF_UP);
        } catch (Exception ignored) {
            return null;
        }
    }
}
