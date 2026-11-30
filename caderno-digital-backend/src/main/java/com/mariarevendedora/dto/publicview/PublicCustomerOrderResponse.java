package com.mariarevendedora.dto.publicview;

import com.mariarevendedora.domain.enums.PaymentStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record PublicCustomerOrderResponse(
        Long id,
        String brandGroupName,
        String orderNumber,
        LocalDate orderDate,
        BigDecimal totalAmount,
        int installmentsCount,
        PaymentStatus status,
        List<PublicInstallmentResponse> installments
) {}
