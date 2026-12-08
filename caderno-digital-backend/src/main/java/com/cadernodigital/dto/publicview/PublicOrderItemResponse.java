package com.cadernodigital.dto.publicview;

import java.math.BigDecimal;

public record PublicOrderItemResponse(
        String productCode,
        String productName,
        int quantity,
        BigDecimal unitPrice,
        BigDecimal totalPrice
) {}
