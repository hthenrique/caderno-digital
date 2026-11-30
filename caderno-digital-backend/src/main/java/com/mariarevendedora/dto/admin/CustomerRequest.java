package com.mariarevendedora.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CustomerRequest(
        @NotBlank(message = "Nome completo é obrigatório")
        @Size(max = 150, message = "Nome deve ter no máximo 150 caracteres")
        String fullName,

        @NotBlank(message = "Celular com DDD é obrigatório")
        String phone,

        String cpf
) {}
