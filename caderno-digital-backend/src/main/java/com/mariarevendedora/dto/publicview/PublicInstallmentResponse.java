package com.mariarevendedora.dto.publicview;

import com.mariarevendedora.domain.enums.PaymentStatus;
import java.math.BigDecimal;
import java.time.LocalDate;

public record PublicInstallmentResponse(
        int installmentNumber,
        int totalInstallments,
        BigDecimal amount,
        LocalDate dueDate,
        LocalDate paidAt,
        PaymentStatus status
) {}
