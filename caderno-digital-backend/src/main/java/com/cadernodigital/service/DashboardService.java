package com.cadernodigital.service;

import com.cadernodigital.dto.admin.DashboardResponse;
import com.cadernodigital.repository.InstallmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
public class DashboardService {

    private final InstallmentRepository installmentRepository;

    public DashboardService(InstallmentRepository installmentRepository) {
        this.installmentRepository = installmentRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getSummary() {
        LocalDate today = LocalDate.now();
        return new DashboardResponse(
                installmentRepository.sumPaidAmount(),
                installmentRepository.sumUnpaidAmount(),
                installmentRepository.countOverdue(today),
                installmentRepository.sumOverdueAmount(today),
                installmentRepository.countCustomersWithPendingInstallments()
        );
    }
}
