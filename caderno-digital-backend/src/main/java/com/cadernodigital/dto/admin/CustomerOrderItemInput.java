package com.cadernodigital.dto.admin;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record CustomerOrderItemInput(
        @Size(max = 60, message = "Código do produto deve ter no máximo 60 caracteres")
        String productCode,

        @NotBlank(message = "Nome do produto é obrigatório")
        @Size(max = 200, message = "Nome do produto deve ter no máximo 200 caracteres")
        String productName,

        @NotNull(message = "Quantidade é obrigatória")
        @Min(value = 1, message = "Quantidade mínima é 1")
        Integer quantity,

        @NotNull(message = "Valor unitário é obrigatório")
        @DecimalMin(value = "0.01", message = "Valor unitário deve ser maior que zero")
        BigDecimal unitPrice,

        @DecimalMin(value = "0.00", message = "Valor do revendedor deve ser maior ou igual a zero")
        BigDecimal resellerUnitPrice
) {}
