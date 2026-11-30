package com.mariarevendedora.dto.admin;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;

public record InstallmentInput(
        @NotNull(message = "Número da parcela é obrigatório")
        @Min(value = 1, message = "Número da parcela deve ser >= 1")
        Integer installmentNumber,

        @NotNull(message = "Valor da parcela é obrigatório")
        @DecimalMin(value = "0.01", message = "Valor da parcela deve ser maior que zero")
        BigDecimal amount,

        @NotNull(message = "Data de vencimento é obrigatória")
        LocalDate dueDate
) {}
