package com.cadernodigital.service;

import com.cadernodigital.dto.admin.ExtractedInvoiceItemResponse;
import com.cadernodigital.dto.admin.ExtractedInvoiceResponse;
import com.cadernodigital.exception.BusinessException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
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
import java.util.function.LongConsumer;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class InvoiceExtractionService {

    private static final Logger log = LoggerFactory.getLogger(InvoiceExtractionService.class);
    private static final String GEMINI_URL_TEMPLATE =
            "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}";

    private static final String EXTRACTION_PROMPT = """
            Analise esta nota fiscal (DANFE) ou espelho de pedido de fornecedora de cosméticos (ex: Natura, Avon, O Boticário, Eudora).
            A imagem pode estar rotacionada (90 graus). Leia todas as colunas na orientação correta da tabela.
            Extraia os dados em JSON estritamente no formato abaixo, sem texto adicional:
            {
              "orderNumber": "string ou null (número do PEDIDO, NÃO o número da nota fiscal/DANFE)",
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
            - Para orderNumber, extraia o número do PEDIDO (geralmente identificado como "PEDIDO" ou localizado ao lado do campo "DT" na nota). NUNCA use o número da Nota Fiscal / DANFE ("Nº" / "Série") no lugar do pedido; se o número do pedido não estiver visível na foto, retorne null.
            - Datas brasileiras no formato DD/MM/AA (ex: 23/11/26) significam 20AA-MM-DD (ex: 2026-11-23), nunca inverta dia com ano.
            - Ignore completamente linhas de "FCI ..." abaixo dos produtos; elas são apenas códigos fiscais do item acima, não são produtos separados.
            - Em productCode, informe o código numérico curto que aparece antes do hífen na coluna DESCRIÇÃO (ex: "2829" em "*2829-TODODIA..." ou "73564" em "73564-EKOS..."). NUNCA use o código longo "00000000..." da coluna COD PROD.
            - Em productName, copie fielmente o texto da coluna DESCRIÇÃO do produto (sem a sublinha FCI).
            - Leia QTD, V. UNIT e VALOR TOTAL exatamente na mesma linha do produto, garantindo que quantity * unitPrice corresponda ao VALOR TOTAL daquela linha.
            - Ignore linhas de frete, descontos globais ou totais na lista de items; liste apenas os produtos.
            - Se a nota mostrar apenas o valor total do item e a quantidade, calcule unitPrice = totalItem / quantity.
            - Use ponto como separador decimal.
            """;

    private static final Pattern DESCRIPTION_CODE_PREFIX = Pattern.compile("^\\*?(\\d{3,8})\\s*-\\s*(.+)$");
    private static final String DEFAULT_MODEL = "gemini-2.5-flash";
    private static final String DEFAULT_FALLBACK_MODEL = "gemini-2.5-flash-lite";
    private static final int MAX_ATTEMPTS_PER_MODEL = 2;
    private static final long RETRY_DELAY_MS = 1200L;

    private final String apiKey;
    private final String model;
    private final String fallbackModel;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;
    private final LongConsumer sleepFn;

    @Autowired
    public InvoiceExtractionService(
            @Value("${app.gemini.api-key:}") String apiKey,
            @Value("${app.gemini.model:" + DEFAULT_MODEL + "}") String model,
            @Value("${app.gemini.fallback-model:" + DEFAULT_FALLBACK_MODEL + "}") String fallbackModel,
            ObjectMapper objectMapper
    ) {
        this(apiKey, model, fallbackModel, objectMapper, RestClient.create(), InvoiceExtractionService::sleepQuietly);
    }

    InvoiceExtractionService(
            String apiKey,
            String model,
            String fallbackModel,
            ObjectMapper objectMapper,
            RestClient restClient,
            LongConsumer sleepFn
    ) {
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.model = model != null && !model.isBlank() ? model.trim() : DEFAULT_MODEL;
        this.fallbackModel = fallbackModel != null ? fallbackModel.trim() : "";
        this.objectMapper = objectMapper;
        this.restClient = restClient;
        this.sleepFn = sleepFn;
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

        String rawResponse = callGeminiWithRetryAndFallback(requestBody);
        return parseGeminiResponse(rawResponse);
    }

    private String callGeminiWithRetryAndFallback(Map<String, Object> requestBody) {
        List<String> modelsToTry = buildModelOrder();
        RestClientResponseException lastHttpError = null;
        Exception lastConnectionError = null;

        for (String targetModel : modelsToTry) {
            for (int attempt = 1; attempt <= MAX_ATTEMPTS_PER_MODEL; attempt++) {
                try {
                    return restClient.post()
                            .uri(GEMINI_URL_TEMPLATE, targetModel, apiKey)
                            .contentType(MediaType.APPLICATION_JSON)
                            .body(requestBody)
                            .retrieve()
                            .body(String.class);
                } catch (RestClientResponseException ex) {
                    int status = ex.getStatusCode().value();
                    log.warn("Erro na API Gemini [modelo={}, tentativa={}/{}] (status {}): {}",
                            targetModel, attempt, MAX_ATTEMPTS_PER_MODEL, ex.getStatusCode(), ex.getResponseBodyAsString());

                    if (!isRetryableStatus(status)) {
                        throw new BusinessException(
                                "Falha ao processar a nota fiscal na API Gemini (status " + status + ").",
                                HttpStatus.BAD_GATEWAY
                        );
                    }
                    lastHttpError = ex;
                } catch (Exception ex) {
                    log.warn("Erro de conexão na API Gemini [modelo={}, tentativa={}/{}]: {}",
                            targetModel, attempt, MAX_ATTEMPTS_PER_MODEL, ex.getMessage());
                    lastConnectionError = ex;
                }

                if (attempt < MAX_ATTEMPTS_PER_MODEL) {
                    sleepFn.accept(RETRY_DELAY_MS);
                }
            }
        }

        if (lastHttpError != null) {
            throw new BusinessException(
                    "Falha ao processar a nota fiscal na API Gemini (status " + lastHttpError.getStatusCode().value() + "). Tente novamente em instantes.",
                    HttpStatus.BAD_GATEWAY
            );
        }
        log.error("Erro ao chamar API Gemini após retentativas", lastConnectionError);
        throw new BusinessException("Não foi possível conectar ao serviço de leitura da nota.", HttpStatus.BAD_GATEWAY);
    }

    private List<String> buildModelOrder() {
        List<String> models = new ArrayList<>();
        models.add(model);
        if (!fallbackModel.isBlank() && !fallbackModel.equals(model)) {
            models.add(fallbackModel);
        }
        return models;
    }

    private boolean isRetryableStatus(int status) {
        return status == 429 || status == 500 || status == 502 || status == 503 || status == 504;
    }

    private static void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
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
                    productName = stripFciPrefix(productName);
                    if (productName.isEmpty() || looksLikeUuidFragment(productName)) continue;

                    String productCode = textOrNull(itemNode.get("productCode"));
                    if (productCode != null && looksLikeUuidFragment(productCode)) {
                        productCode = null;
                    }
                    Matcher descCodeMatcher = DESCRIPTION_CODE_PREFIX.matcher(productName);
                    if (descCodeMatcher.matches()) {
                        productCode = descCodeMatcher.group(1);
                        productName = descCodeMatcher.group(2).trim();
                    }
                    int quantity = Math.max(1, itemNode.path("quantity").asInt(1));
                    BigDecimal resellerUnitPrice = parsePositiveDecimalOrNull(itemNode.get("unitPrice"));
                    if (resellerUnitPrice == null) {
                        resellerUnitPrice = BigDecimal.ZERO;
                    }
                    items.add(new ExtractedInvoiceItemResponse(productCode, productName, quantity, null, resellerUnitPrice));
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

    private String stripFciPrefix(String name) {
        return name.replaceFirst("(?i)^FCI\\s+[0-9A-F]{6,8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{8,12}\\s*", "").trim();
    }

    private boolean looksLikeUuidFragment(String value) {
        String trimmed = value.trim();
        return trimmed.matches("(?i)^-?[0-9A-F]{4,8}-[0-9A-F]{4}-[0-9A-F]{4}.*");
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
