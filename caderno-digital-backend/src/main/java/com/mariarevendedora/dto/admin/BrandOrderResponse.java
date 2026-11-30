package com.mariarevendedora.dto.admin;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record BrandOrderResponse(
        Long id,
        Long brandGroupId,
        String brandGroupName,
        String orderNumber,
        BigDecimal totalInvoiceAmount,
        LocalDate orderDate,
        String notes,
        List<CustomerOrderResponse> customerOrders
) {}
