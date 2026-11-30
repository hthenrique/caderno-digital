package com.mariarevendedora.service;

import com.mariarevendedora.domain.entity.CustomerOrder;
import com.mariarevendedora.domain.entity.Installment;
import com.mariarevendedora.dto.admin.InstallmentResponse;
import com.mariarevendedora.dto.admin.UpdateInstallmentRequest;
import com.mariarevendedora.exception.BusinessException;
import com.mariarevendedora.repository.InstallmentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;

@Service
public class InstallmentService {

    private final InstallmentRepository installmentRepository;

    public InstallmentService(InstallmentRepository installmentRepository) {
        this.installmentRepository = installmentRepository;
    }

    @Transactional
    public InstallmentResponse markAsPaid(Long id) {
        Installment installment = installmentRepository.findById(id)
                .orElseThrow(() -> new BusinessException("Parcela não encontrada", HttpStatus.NOT_FOUND));
        installment.setPaidAt(LocalDate.now());
        Installment saved = installmentRepository.save(installment);
        return toDto(saved);
    }

    @Transactional
    public InstallmentResponse markAsPending(Long id) {
        Installment installment = installmentRepository.findById(id)
                .orElseThrow(() -> new BusinessException("Parcela não encontrada", HttpStatus.NOT_FOUND));
        installment.setPaidAt(null);
        Installment saved = installmentRepository.save(installment);
        return toDto(saved);
    }

    @Transactional
    public InstallmentResponse update(Long id, UpdateInstallmentRequest request) {
        Installment installment = installmentRepository.findById(id)
                .orElseThrow(() -> new BusinessException("Parcela não encontrada", HttpStatus.NOT_FOUND));
        installment.setAmount(request.amount());
        installment.setDueDate(request.dueDate());
        Installment saved = installmentRepository.save(installment);

        CustomerOrder customerOrder = saved.getCustomerOrder();
        BigDecimal newTotal = customerOrder.getInstallments().stream()
                .map(Installment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        customerOrder.setTotalAmount(newTotal);

        return toDto(saved);
    }

    private InstallmentResponse toDto(Installment inst) {
        return new InstallmentResponse(
                inst.getId(),
                inst.getInstallmentNumber(),
                inst.getCustomerOrder().getInstallmentsCount(),
                inst.getAmount(),
                inst.getDueDate(),
                inst.getPaidAt(),
                inst.computeStatus(LocalDate.now())
        );
    }
}
