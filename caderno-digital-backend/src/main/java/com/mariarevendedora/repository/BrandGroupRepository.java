package com.mariarevendedora.repository;

import com.mariarevendedora.domain.entity.BrandGroup;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BrandGroupRepository extends JpaRepository<BrandGroup, Long> {
    List<BrandGroup> findAllByOrderByNameAsc();
    List<BrandGroup> findByActiveTrueOrderByNameAsc();
    boolean existsByCode(String code);
    boolean existsByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
