package com.cadernodigital.dto.admin;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ExtractedInvoiceResponse(
        String orderNumber,
        LocalDate orderDate,
        BigDecimal totalInvoiceAmount,
        List<ExtractedInvoiceItemResponse> items
) {}
