package com.cadernodigital.repository;

import com.cadernodigital.domain.entity.CustomerOrderItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CustomerOrderItemRepository extends JpaRepository<CustomerOrderItem, Long> {
    List<CustomerOrderItem> findByCustomerOrderIdInOrderByIdAsc(List<Long> customerOrderIds);
}
