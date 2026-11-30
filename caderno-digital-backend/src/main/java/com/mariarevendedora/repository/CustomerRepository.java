package com.mariarevendedora.repository;

import com.mariarevendedora.domain.entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
    Optional<Customer> findByPhone(String phone);
    Optional<Customer> findByCpf(String cpf);
    boolean existsByPhone(String phone);
    boolean existsByCpf(String cpf);
    boolean existsByPhoneAndIdNot(String phone, Long id);
    boolean existsByCpfAndIdNot(String cpf, Long id);
    List<Customer> findAllByOrderByFullNameAsc();
}
