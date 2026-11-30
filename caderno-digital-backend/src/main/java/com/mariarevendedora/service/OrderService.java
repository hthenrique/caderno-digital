package com.mariarevendedora.service;

import com.mariarevendedora.domain.entity.BrandGroup;
import com.mariarevendedora.domain.entity.BrandOrder;
import com.mariarevendedora.domain.entity.Customer;
import com.mariarevendedora.domain.entity.CustomerOrder;
import com.mariarevendedora.domain.entity.Installment;
import com.mariarevendedora.dto.admin.*;
import com.mariarevendedora.exception.BusinessException;
import com.mariarevendedora.repository.BrandGroupRepository;
import com.mariarevendedora.repository.BrandOrderRepository;
import com.mariarevendedora.repository.CustomerOrderRepository;
import com.mariarevendedora.repository.CustomerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class OrderService {

    private final BrandOrderRepository brandOrderRepository;
    private final BrandGroupRepository brandGroupRepository;
    private final CustomerRepository customerRepository;
    private final CustomerOrderRepository customerOrderRepository;

    public OrderService(
            BrandOrderRepository brandOrderRepository,
            BrandGroupRepository brandGroupRepository,
            CustomerRepository customerRepository,
            CustomerOrderRepository customerOrderRepository
    ) {
        this.brandOrderRepository = brandOrderRepository;
        this.brandGroupRepository = brandGroupRepository;
        this.customerRepository = customerRepository;
        this.customerOrderRepository = customerOrderRepository;
    }

    @Transactional(readOnly = true)
    public List<BrandOrderResponse> findAll() {
        List<BrandOrder> orders = brandOrderRepository.findAllWithBrandGroupOrderByOrderDateDesc();
        if (orders.isEmpty()) {
            return List.of();
        }
        List<Long> orderIds = orders.stream().map(BrandOrder::getId).toList();
        List<CustomerOrder> allCustomerOrders = customerOrderRepository.findDetailedByBrandOrderIds(orderIds);
        Map<Long, List<CustomerOrder>> groupedByOrderId = allCustomerOrders.stream()
                .collect(Collectors.groupingBy(co -> co.getBrandOrder().getId()));

        LocalDate today = LocalDate.now();
        return orders.stream()
                .map(bo -> toDto(bo, groupedByOrderId.getOrDefault(bo.getId(), List.of()), today))
                .toList();
    }

    @Transactional
    public BrandOrderResponse create(CreateBrandOrderRequest request) {
        BrandGroup brandGroup = brandGroupRepository.findById(request.brandGroupId())
                .orElseThrow(() -> new BusinessException("Marca/Grupo não encontrado", HttpStatus.NOT_FOUND));

        String orderNumber = request.orderNumber().trim();
        if (brandOrderRepository.existsByBrandGroupIdAndOrderNumber(brandGroup.getId(), orderNumber)) {
            throw new BusinessException("Já existe um pedido com este número para esta marca", HttpStatus.CONFLICT);
        }

        BrandOrder brandOrder = new BrandOrder();
        brandOrder.setBrandGroup(brandGroup);
        brandOrder.setOrderNumber(orderNumber);
        brandOrder.setTotalInvoiceAmount(request.totalInvoiceAmount());
        brandOrder.setOrderDate(request.orderDate());
        brandOrder.setNotes(request.notes() != null && !request.notes().isBlank() ? request.notes().trim() : null);

        Set<Long> seenCustomerIds = new HashSet<>();
        for (CustomerOrderInput coInput : request.customerOrders()) {
            if (!seenCustomerIds.add(coInput.customerId())) {
                throw new BusinessException("Não é permitido vincular a mesma cliente duas vezes no mesmo pedido");
            }
            Customer customer = customerRepository.findById(coInput.customerId())
                    .orElseThrow(() -> new BusinessException("Cliente não encontrada (ID " + coInput.customerId() + ")", HttpStatus.NOT_FOUND));

            CustomerOrder customerOrder = new CustomerOrder();
            customerOrder.setBrandOrder(brandOrder);
            customerOrder.setCustomer(customer);
            customerOrder.setInstallmentsCount(coInput.installmentsCount());

            List<Installment> installments = buildInstallments(customerOrder, coInput, request.orderDate());
            BigDecimal computedTotal = installments.stream()
                    .map(Installment::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            customerOrder.setTotalAmount(computedTotal);
            customerOrder.getInstallments().addAll(installments);

            brandOrder.getCustomerOrders().add(customerOrder);
        }

        BrandOrder saved = brandOrderRepository.save(brandOrder);
        LocalDate today = LocalDate.now();
        return toDto(saved, saved.getCustomerOrders(), today);
    }

    @Transactional
    public void delete(Long id) {
        BrandOrder brandOrder = brandOrderRepository.findById(id)
                .orElseThrow(() -> new BusinessException("Pedido não encontrado", HttpStatus.NOT_FOUND));
        brandOrderRepository.delete(brandOrder);
    }

    private List<Installment> buildInstallments(CustomerOrder customerOrder, CustomerOrderInput input, LocalDate orderDate) {
        int count = input.installmentsCount();
        if (input.installments() != null && !input.installments().isEmpty()) {
            if (input.installments().size() != count) {
                throw new BusinessException("A quantidade de parcelas informada não corresponde à lista de parcelas");
            }
            return input.installments().stream()
                    .sorted(Comparator.comparingInt(InstallmentInput::installmentNumber))
                    .map(item -> {
                        Installment inst = new Installment();
                        inst.setCustomerOrder(customerOrder);
                        inst.setInstallmentNumber(item.installmentNumber());
                        inst.setAmount(item.amount());
                        inst.setDueDate(item.dueDate());
                        return inst;
                    })
                    .toList();
        }

        LocalDate firstDueDate = input.firstDueDate() != null ? input.firstDueDate() : orderDate.plusMonths(1);
        BigDecimal total = input.totalAmount();
        BigDecimal baseAmount = total.divide(BigDecimal.valueOf(count), 2, RoundingMode.DOWN);
        BigDecimal remainder = total.subtract(baseAmount.multiply(BigDecimal.valueOf(count)));

        List<Installment> generated = new ArrayList<>(count);
        for (int i = 1; i <= count; i++) {
            Installment inst = new Installment();
            inst.setCustomerOrder(customerOrder);
            inst.setInstallmentNumber(i);
            BigDecimal amount = (i == 1) ? baseAmount.add(remainder) : baseAmount;
            inst.setAmount(amount);
            inst.setDueDate(firstDueDate.plusMonths(i - 1L));
            generated.add(inst);
        }
        return generated;
    }

    private BrandOrderResponse toDto(BrandOrder bo, List<CustomerOrder> customerOrders, LocalDate today) {
        List<CustomerOrderResponse> coDtos = customerOrders.stream()
                .map(co -> {
                    List<InstallmentResponse> instDtos = co.getInstallments().stream()
                            .sorted(Comparator.comparingInt(Installment::getInstallmentNumber))
                            .map(inst -> new InstallmentResponse(
                                    inst.getId(),
                                    inst.getInstallmentNumber(),
                                    co.getInstallmentsCount(),
                                    inst.getAmount(),
                                    inst.getDueDate(),
                                    inst.getPaidAt(),
                                    inst.computeStatus(today)
                            ))
                            .toList();

                    return new CustomerOrderResponse(
                            co.getId(),
                            co.getCustomer().getId(),
                            co.getCustomer().getFullName(),
                            co.getCustomer().getPhone(),
                            co.getTotalAmount(),
                            co.getInstallmentsCount(),
                            co.computeStatus(today),
                            instDtos
                    );
                })
                .toList();

        return new BrandOrderResponse(
                bo.getId(),
                bo.getBrandGroup().getId(),
                bo.getBrandGroup().getName(),
                bo.getOrderNumber(),
                bo.getTotalInvoiceAmount(),
                bo.getOrderDate(),
                bo.getNotes(),
                coDtos
        );
    }
}
