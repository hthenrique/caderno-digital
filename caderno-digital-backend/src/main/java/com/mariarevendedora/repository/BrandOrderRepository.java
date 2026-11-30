package com.mariarevendedora.repository;

import com.mariarevendedora.domain.entity.BrandOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface BrandOrderRepository extends JpaRepository<BrandOrder, Long> {
    boolean existsByBrandGroupIdAndOrderNumber(Long brandGroupId, String orderNumber);
    boolean existsByBrandGroupId(Long brandGroupId);

    @Query("SELECT DISTINCT bo FROM BrandOrder bo JOIN FETCH bo.brandGroup ORDER BY bo.orderDate DESC, bo.id DESC")
    List<BrandOrder> findAllWithBrandGroupOrderByOrderDateDesc();

    @Query("SELECT bo FROM BrandOrder bo JOIN FETCH bo.brandGroup WHERE bo.id = :id")
    Optional<BrandOrder> findByIdWithBrandGroup(Long id);
}
