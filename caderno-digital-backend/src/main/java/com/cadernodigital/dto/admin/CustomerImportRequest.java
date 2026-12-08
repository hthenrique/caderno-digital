package com.cadernodigital.dto.admin;

import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record CustomerImportRequest(
        @NotEmpty(message = "Informe ao menos um contato para importar")
        List<CustomerRequest> contacts
) {}
