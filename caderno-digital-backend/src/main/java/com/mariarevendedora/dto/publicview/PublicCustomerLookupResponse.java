package com.mariarevendedora.dto.publicview;

import java.util.List;

public record PublicCustomerLookupResponse(
        String firstName,
        List<PublicCustomerOrderResponse> orders
) {}
