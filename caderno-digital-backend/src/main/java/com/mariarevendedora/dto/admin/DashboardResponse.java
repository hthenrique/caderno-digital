package com.mariarevendedora.dto.admin;

import java.math.BigDecimal;

public record DashboardResponse(
        BigDecimal totalReceived,
        BigDecimal totalToReceive,
        long overdueInstallmentsCount,
        BigDecimal overdueAmount,
        long customersWithPendingCount
) {}
