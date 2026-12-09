package com.cadernodigital.dto.admin;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record ProductResponse(
        Long id,
        String productCode,
        String productName,
        BigDecimal resellerUnitPrice,
        BigDecimal saleUnitPrice,
        OffsetDateTime updatedAt
) {}
