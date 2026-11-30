package com.mariarevendedora.service;

import com.mariarevendedora.domain.entity.Customer;
import com.mariarevendedora.domain.entity.CustomerOrder;
import com.mariarevendedora.dto.publicview.PublicCustomerLookupResponse;
import com.mariarevendedora.dto.publicview.PublicCustomerOrderResponse;
import com.mariarevendedora.dto.publicview.PublicInstallmentResponse;
import com.mariarevendedora.exception.BusinessException;
import com.mariarevendedora.repository.CustomerOrderRepository;
import com.mariarevendedora.repository.CustomerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
public class PublicLookupService {

    private final CustomerRepository customerRepository;
    private final CustomerOrderRepository customerOrderRepository;
    private final DocumentNormalizer normalizer;

    public PublicLookupService(
            CustomerRepository customerRepository,
            CustomerOrderRepository customerOrderRepository,
            DocumentNormalizer normalizer
    ) {
        this.customerRepository = customerRepository;
        this.customerOrderRepository = customerOrderRepository;
        this.normalizer = normalizer;
    }

    @Transactional(readOnly = true)
    public PublicCustomerLookupResponse lookupByPhoneOrCpf(String rawQuery) {
        String digits = normalizer.digitsOnly(rawQuery);
        if (digits.length() < 10 || digits.length() > 11) {
            throw new BusinessException("Informe um celular com DDD ou CPF válido", HttpStatus.BAD_REQUEST);
        }

        // Exact match (=) only: try phone first, then CPF if 11 digits
        Optional<Customer> customerOpt = customerRepository.findByPhone(digits);
        if (customerOpt.isEmpty() && digits.length() == 11) {
            customerOpt = customerRepository.findByCpf(digits);
        }

        Customer customer = customerOpt.orElseThrow(
                () -> new BusinessException("Nenhum registro encontrado para os dados informados", HttpStatus.NOT_FOUND)
        );

        LocalDate today = LocalDate.now();
        List<CustomerOrder> orders = customerOrderRepository.findDetailedByCustomerId(customer.getId());

        List<PublicCustomerOrderResponse> orderDtos = orders.stream()
                .map(co -> toPublicOrderDto(co, today))
                .toList();

        return new PublicCustomerLookupResponse(customer.getFirstName(), orderDtos);
    }

    private PublicCustomerOrderResponse toPublicOrderDto(CustomerOrder co, LocalDate today) {
        List<PublicInstallmentResponse> installmentDtos = co.getInstallments().stream()
                .map(inst -> new PublicInstallmentResponse(
                        inst.getInstallmentNumber(),
                        co.getInstallmentsCount(),
                        inst.getAmount(),
                        inst.getDueDate(),
                        inst.getPaidAt(),
                        inst.computeStatus(today)
                ))
                .toList();

        return new PublicCustomerOrderResponse(
                co.getId(),
                co.getBrandOrder().getBrandGroup().getName(),
                co.getBrandOrder().getOrderNumber(),
                co.getBrandOrder().getOrderDate(),
                co.getTotalAmount(),
                co.getInstallmentsCount(),
                co.computeStatus(today),
                installmentDtos
        );
    }
}
