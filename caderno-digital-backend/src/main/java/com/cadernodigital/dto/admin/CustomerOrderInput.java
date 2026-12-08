package com.cadernodigital.dto.admin;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record CustomerOrderInput(
        @NotNull(message = "Cliente é obrigatório")
        Long customerId,

        @NotNull(message = "Valor total do cliente é obrigatório")
        @DecimalMin(value = "0.01", message = "Valor deve ser maior que zero")
        BigDecimal totalAmount,

        @NotNull(message = "Quantidade de parcelas é obrigatória")
        @Min(value = 1, message = "Mínimo de 1 parcela")
        Integer installmentsCount,

        LocalDate firstDueDate,

        @Valid
        List<CustomerOrderItemInput> items,

        @Valid
        List<InstallmentInput> installments
) {}
