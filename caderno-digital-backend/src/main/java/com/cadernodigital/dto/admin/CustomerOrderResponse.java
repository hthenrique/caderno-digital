package com.cadernodigital.dto.admin;

import com.cadernodigital.domain.enums.PaymentStatus;
import java.math.BigDecimal;
import java.util.List;

public record CustomerOrderResponse(
        Long id,
        Long customerId,
        String customerName,
        String customerPhone,
        BigDecimal totalAmount,
        int installmentsCount,
        PaymentStatus status,
        List<CustomerOrderItemResponse> items,
        List<InstallmentResponse> installments
) {}
