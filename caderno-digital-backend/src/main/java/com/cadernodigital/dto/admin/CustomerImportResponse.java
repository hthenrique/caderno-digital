package com.cadernodigital.dto.admin;

import java.util.List;

public record CustomerImportResponse(
        List<CustomerResponse> created,
        List<String> skippedDuplicates,
        List<String> errors
) {}
