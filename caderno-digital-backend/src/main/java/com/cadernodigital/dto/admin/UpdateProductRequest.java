package com.cadernodigital.dto.admin;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record UpdateProductRequest(
        @NotBlank(message = "Código do produto é obrigatório")
        @Size(max = 60, message = "Código do produto deve ter no máximo 60 caracteres")
        String productCode,

        @NotBlank(message = "Nome do produto é obrigatório")
        @Size(max = 200, message = "Nome do produto deve ter no máximo 200 caracteres")
        String productName,

        @DecimalMin(value = "0.00", message = "Valor da revendedora deve ser >= 0")
        BigDecimal resellerUnitPrice,

        @DecimalMin(value = "0.00", message = "Valor do cliente deve ser >= 0")
        BigDecimal saleUnitPrice
) {}
