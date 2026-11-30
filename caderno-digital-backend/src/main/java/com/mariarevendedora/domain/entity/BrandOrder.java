package com.mariarevendedora.domain.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
    name = "brand_orders",
    uniqueConstraints = @UniqueConstraint(name = "uq_brand_order_number", columnNames = {"brand_group_id", "order_number"})
)
public class BrandOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "brand_group_id", nullable = false)
    private BrandGroup brandGroup;

    @Column(name = "order_number", nullable = false, length = 60)
    private String orderNumber;

    @Column(name = "total_invoice_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalInvoiceAmount;

    @Column(name = "order_date", nullable = false)
    private LocalDate orderDate;

    @Column(length = 500)
    private String notes;

    @OneToMany(mappedBy = "brandOrder", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<CustomerOrder> customerOrders = new ArrayList<>();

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
    public BrandGroup getBrandGroup() { return brandGroup; }
    public void setBrandGroup(BrandGroup brandGroup) { this.brandGroup = brandGroup; }
    public String getOrderNumber() { return orderNumber; }
    public void setOrderNumber(String orderNumber) { this.orderNumber = orderNumber; }
    public BigDecimal getTotalInvoiceAmount() { return totalInvoiceAmount; }
    public void setTotalInvoiceAmount(BigDecimal totalInvoiceAmount) { this.totalInvoiceAmount = totalInvoiceAmount; }
    public LocalDate getOrderDate() { return orderDate; }
    public void setOrderDate(LocalDate orderDate) { this.orderDate = orderDate; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public List<CustomerOrder> getCustomerOrders() { return customerOrders; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
}
