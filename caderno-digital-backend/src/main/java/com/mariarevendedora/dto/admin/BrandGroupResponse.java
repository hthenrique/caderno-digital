package com.mariarevendedora.dto.admin;

public record BrandGroupResponse(
        Long id,
        String code,
        String name,
        boolean active
) {}
