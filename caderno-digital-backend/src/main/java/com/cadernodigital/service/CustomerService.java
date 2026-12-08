package com.cadernodigital.service;

import com.cadernodigital.domain.entity.Customer;
import com.cadernodigital.dto.admin.CustomerImportResponse;
import com.cadernodigital.dto.admin.CustomerRequest;
import com.cadernodigital.dto.admin.CustomerResponse;
import com.cadernodigital.exception.BusinessException;
import com.cadernodigital.repository.CustomerOrderRepository;
import com.cadernodigital.repository.CustomerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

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
    public CustomerImportResponse importContacts(List<CustomerRequest> contacts) {
        List<CustomerResponse> created = new ArrayList<>();
        List<String> skippedDuplicates = new ArrayList<>();
        List<String> errors = new ArrayList<>();
        Set<String> seenPhones = new HashSet<>();
        Set<String> seenCpfs = new HashSet<>();

        for (CustomerRequest contact : contacts) {
            String rawName = contact.fullName() == null ? "" : contact.fullName().trim();
            String label = rawName.isEmpty() ? "(Sem nome)" : rawName;

            if (rawName.isEmpty()) {
                errors.add(label + ": Nome completo é obrigatório");
                continue;
            }
            if (rawName.length() > 150) {
                errors.add(label + ": Nome deve ter no máximo 150 caracteres");
                continue;
            }
            if (contact.phone() == null || contact.phone().isBlank()) {
                errors.add(label + ": Celular com DDD é obrigatório");
                continue;
            }

            try {
                String phone = normalizer.normalizePhone(contact.phone());
                String cpf = normalizer.normalizeOptionalCpf(contact.cpf());

                if (!seenPhones.add(phone) || customerRepository.existsByPhone(phone)) {
                    skippedDuplicates.add(label + " (" + phone + "): celular já cadastrado");
                    continue;
                }
                if (cpf != null && (!seenCpfs.add(cpf) || customerRepository.existsByCpf(cpf))) {
                    skippedDuplicates.add(label + ": CPF já cadastrado");
                    continue;
                }

                Customer customer = new Customer();
                customer.setFullName(rawName);
                customer.setPhone(phone);
                customer.setCpf(cpf);
                created.add(toDto(customerRepository.save(customer)));
            } catch (BusinessException ex) {
                errors.add(label + ": " + ex.getMessage());
            }
        }

        return new CustomerImportResponse(created, skippedDuplicates, errors);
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
