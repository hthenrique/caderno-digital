package com.mariarevendedora.dto.admin;

import com.mariarevendedora.domain.enums.PaymentStatus;
import java.math.BigDecimal;
import java.time.LocalDate;

public record InstallmentResponse(
        Long id,
        int installmentNumber,
        int totalInstallments,
        BigDecimal amount,
        LocalDate dueDate,
        LocalDate paidAt,
        PaymentStatus status
) {}
