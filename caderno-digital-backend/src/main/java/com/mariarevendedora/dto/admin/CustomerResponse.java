package com.mariarevendedora.dto.admin;

public record CustomerResponse(
        Long id,
        String fullName,
        String phone,
        String cpf
) {}
