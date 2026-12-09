package com.cadernodigital.dto.admin;

import java.math.BigDecimal;

public record CustomerOrderItemResponse(
        Long id,
        String productCode,
        String productName,
        int quantity,
        BigDecimal unitPrice,
        BigDecimal resellerUnitPrice,
        BigDecimal totalPrice
) {}
