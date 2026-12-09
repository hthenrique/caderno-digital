package com.cadernodigital.domain.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_code", nullable = false, unique = true, length = 60)
    private String productCode;

    @Column(name = "product_name", nullable = false, length = 200)
    private String productName;

    @Column(name = "reseller_unit_price", precision = 10, scale = 2)
    private BigDecimal resellerUnitPrice;

    @Column(name = "sale_unit_price", precision = 10, scale = 2)
    private BigDecimal saleUnitPrice;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        OffsetDateTime now = OffsetDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = OffsetDateTime.now();
    }

    public Long getId() { return id; }
    public String getProductCode() { return productCode; }
    public void setProductCode(String productCode) { this.productCode = productCode; }
    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }
    public BigDecimal getResellerUnitPrice() { return resellerUnitPrice; }
    public void setResellerUnitPrice(BigDecimal resellerUnitPrice) { this.resellerUnitPrice = resellerUnitPrice; }
    public BigDecimal getSaleUnitPrice() { return saleUnitPrice; }
    public void setSaleUnitPrice(BigDecimal saleUnitPrice) { this.saleUnitPrice = saleUnitPrice; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
}
