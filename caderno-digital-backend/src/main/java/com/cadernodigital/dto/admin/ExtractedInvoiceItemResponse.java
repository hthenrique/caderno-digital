package com.cadernodigital.dto.admin;

import java.math.BigDecimal;

public record ExtractedInvoiceItemResponse(
        String productCode,
        String productName,
        int quantity,
        BigDecimal unitPrice,
        BigDecimal resellerUnitPrice
) {}
