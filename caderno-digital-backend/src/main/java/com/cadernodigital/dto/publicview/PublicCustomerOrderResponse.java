package com.cadernodigital.dto.publicview;

import com.cadernodigital.domain.enums.PaymentStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record PublicCustomerOrderResponse(
        Long id,
        String brandGroupName,
        String orderNumber,
        LocalDate orderDate,
        String notes,
        BigDecimal totalAmount,
        int installmentsCount,
        PaymentStatus status,
        List<PublicOrderItemResponse> items,
        List<PublicInstallmentResponse> installments
) {}
