package com.mariarevendedora.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BrandGroupRequest(
        @NotBlank(message = "Nome da marca é obrigatório")
        @Size(max = 120, message = "Nome da marca deve ter no máximo 120 caracteres")
        String name,
        Boolean active
) {}
