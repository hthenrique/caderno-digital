package com.mariarevendedora.repository;

import com.mariarevendedora.domain.entity.CustomerOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, Long> {
    boolean existsByCustomerId(Long customerId);

    @Query("""
        SELECT DISTINCT co FROM CustomerOrder co
        JOIN FETCH co.brandOrder bo
        JOIN FETCH bo.brandGroup
        LEFT JOIN FETCH co.installments
        WHERE co.customer.id = :customerId
        ORDER BY bo.orderDate DESC, co.id DESC
        """)
    List<CustomerOrder> findDetailedByCustomerId(Long customerId);

    @Query("""
        SELECT DISTINCT co FROM CustomerOrder co
        JOIN FETCH co.customer
        LEFT JOIN FETCH co.installments
        WHERE co.brandOrder.id IN :brandOrderIds
        """)
    List<CustomerOrder> findDetailedByBrandOrderIds(List<Long> brandOrderIds);
}
