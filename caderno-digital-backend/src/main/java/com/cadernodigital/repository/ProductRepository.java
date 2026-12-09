package com.cadernodigital.repository;

import com.cadernodigital.domain.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    Optional<Product> findByProductCode(String productCode);

    List<Product> findByProductCodeIn(Collection<String> productCodes);

    List<Product> findAllByOrderByProductNameAsc();

    @Query("""
            SELECT p FROM Product p
            WHERE LOWER(p.productCode) LIKE LOWER(CONCAT('%', :query, '%'))
               OR LOWER(p.productName) LIKE LOWER(CONCAT('%', :query, '%'))
            ORDER BY p.productName ASC
            """)
    List<Product> searchByCodeOrName(@Param("query") String query);
}
