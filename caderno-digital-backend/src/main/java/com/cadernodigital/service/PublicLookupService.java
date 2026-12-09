package com.cadernodigital.service;

import com.cadernodigital.domain.entity.Customer;
import com.cadernodigital.domain.entity.CustomerOrder;
import com.cadernodigital.domain.entity.CustomerOrderItem;
import com.cadernodigital.dto.publicview.PublicCustomerLookupResponse;
import com.cadernodigital.dto.publicview.PublicCustomerOrderResponse;
import com.cadernodigital.dto.publicview.PublicInstallmentResponse;
import com.cadernodigital.dto.publicview.PublicOrderItemResponse;
import com.cadernodigital.exception.BusinessException;
import com.cadernodigital.repository.CustomerOrderItemRepository;
import com.cadernodigital.repository.CustomerOrderRepository;
import com.cadernodigital.repository.CustomerRepository;
import com.cadernodigital.security.RequestAuditFilter;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class PublicLookupService {

    private final CustomerRepository customerRepository;
    private final CustomerOrderRepository customerOrderRepository;
    private final CustomerOrderItemRepository customerOrderItemRepository;
    private final DocumentNormalizer normalizer;

    public PublicLookupService(
            CustomerRepository customerRepository,
            CustomerOrderRepository customerOrderRepository,
            CustomerOrderItemRepository customerOrderItemRepository,
            DocumentNormalizer normalizer
    ) {
        this.customerRepository = customerRepository;
        this.customerOrderRepository = customerOrderRepository;
        this.customerOrderItemRepository = customerOrderItemRepository;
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

        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
            attrs.getRequest().setAttribute(
                    RequestAuditFilter.ACTOR_ATTR,
                    customer.getFullName() + " (consulta=" + digits + ")"
            );
        }

        LocalDate today = LocalDate.now();
        List<CustomerOrder> orders = customerOrderRepository.findDetailedByCustomerId(customer.getId());
        List<Long> orderIds = orders.stream().map(CustomerOrder::getId).toList();
        Map<Long, List<CustomerOrderItem>> itemsByOrderId = orderIds.isEmpty()
                ? Map.of()
                : customerOrderItemRepository.findByCustomerOrderIdInOrderByIdAsc(orderIds).stream()
                        .collect(Collectors.groupingBy(item -> item.getCustomerOrder().getId()));

        List<PublicCustomerOrderResponse> orderDtos = orders.stream()
                .map(co -> toPublicOrderDto(co, itemsByOrderId.getOrDefault(co.getId(), List.of()), today))
                .toList();

        return new PublicCustomerLookupResponse(customer.getFirstName(), orderDtos);
    }

    private PublicCustomerOrderResponse toPublicOrderDto(
            CustomerOrder co,
            List<CustomerOrderItem> items,
            LocalDate today
    ) {
        List<PublicOrderItemResponse> itemDtos = items.stream()
                .map(item -> new PublicOrderItemResponse(
                        item.getProductCode(),
                        item.getProductName(),
                        item.getQuantity(),
                        item.getUnitPrice(),
                        item.getTotalPrice()
                ))
                .toList();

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
                co.getBrandOrder().getNotes(),
                co.getTotalAmount(),
                co.getInstallmentsCount(),
                co.computeStatus(today),
                itemDtos,
                installmentDtos
        );
    }
}
