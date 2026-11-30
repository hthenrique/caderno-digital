package com.mariarevendedora.service;

import com.mariarevendedora.domain.entity.Customer;
import com.mariarevendedora.dto.admin.CustomerRequest;
import com.mariarevendedora.dto.admin.CustomerResponse;
import com.mariarevendedora.exception.BusinessException;
import com.mariarevendedora.repository.CustomerOrderRepository;
import com.mariarevendedora.repository.CustomerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final CustomerOrderRepository customerOrderRepository;
    private final DocumentNormalizer normalizer;

    public CustomerService(
            CustomerRepository customerRepository,
            CustomerOrderRepository customerOrderRepository,
            DocumentNormalizer normalizer
    ) {
        this.customerRepository = customerRepository;
        this.customerOrderRepository = customerOrderRepository;
        this.normalizer = normalizer;
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> findAll() {
        return customerRepository.findAllByOrderByFullNameAsc().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public CustomerResponse create(CustomerRequest request) {
        String phone = normalizer.normalizePhone(request.phone());
        String cpf = normalizer.normalizeOptionalCpf(request.cpf());

        if (customerRepository.existsByPhone(phone)) {
            throw new BusinessException("Já existe uma cliente cadastrada com este celular", HttpStatus.CONFLICT);
        }
        if (cpf != null && customerRepository.existsByCpf(cpf)) {
            throw new BusinessException("Já existe uma cliente cadastrada com este CPF", HttpStatus.CONFLICT);
        }

        Customer customer = new Customer();
        customer.setFullName(request.fullName().trim());
        customer.setPhone(phone);
        customer.setCpf(cpf);

        return toDto(customerRepository.save(customer));
    }

    @Transactional
    public CustomerResponse update(Long id, CustomerRequest request) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new BusinessException("Cliente não encontrada", HttpStatus.NOT_FOUND));

        String phone = normalizer.normalizePhone(request.phone());
        String cpf = normalizer.normalizeOptionalCpf(request.cpf());

        if (customerRepository.existsByPhoneAndIdNot(phone, id)) {
            throw new BusinessException("Já existe outra cliente cadastrada com este celular", HttpStatus.CONFLICT);
        }
        if (cpf != null && customerRepository.existsByCpfAndIdNot(cpf, id)) {
            throw new BusinessException("Já existe outra cliente cadastrada com este CPF", HttpStatus.CONFLICT);
        }

        customer.setFullName(request.fullName().trim());
        customer.setPhone(phone);
        customer.setCpf(cpf);

        return toDto(customerRepository.save(customer));
    }

    @Transactional
    public void delete(Long id) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new BusinessException("Cliente não encontrada", HttpStatus.NOT_FOUND));

        if (customerOrderRepository.existsByCustomerId(id)) {
            throw new BusinessException("Não é possível excluir cliente que possui pedidos vinculados");
        }
        customerRepository.delete(customer);
    }

    private CustomerResponse toDto(Customer customer) {
        return new CustomerResponse(customer.getId(), customer.getFullName(), customer.getPhone(), customer.getCpf());
    }
}
