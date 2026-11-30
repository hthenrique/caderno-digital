package com.mariarevendedora.dto.admin;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record CreateBrandOrderRequest(
        @NotNull(message = "Marca/Grupo é obrigatório")
        Long brandGroupId,

        @NotBlank(message = "Número do pedido é obrigatório")
        @Size(max = 60, message = "Número do pedido deve ter no máximo 60 caracteres")
        String orderNumber,

        @NotNull(message = "Valor total do boleto é obrigatório")
        @DecimalMin(value = "0.00", message = "Valor do boleto deve ser >= 0")
        BigDecimal totalInvoiceAmount,

        @NotNull(message = "Data do pedido é obrigatória")
        LocalDate orderDate,

        @Size(max = 500, message = "Observações devem ter no máximo 500 caracteres")
        String notes,

        @NotEmpty(message = "Vincule pelo menos um cliente ao pedido")
        @Valid
        List<CustomerOrderInput> customerOrders
) {}
