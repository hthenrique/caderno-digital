package com.cadernodigital.domain.entity;

import com.cadernodigital.domain.enums.PaymentStatus;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
    name = "customer_orders",
    uniqueConstraints = @UniqueConstraint(name = "uq_customer_per_brand_order", columnNames = {"brand_order_id", "customer_id"})
)
public class CustomerOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "brand_order_id", nullable = false)
    private BrandOrder brandOrder;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @Column(name = "total_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalAmount;

    @Column(name = "installments_count", nullable = false)
    private Integer installmentsCount;

    @OneToMany(mappedBy = "customerOrder", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("installmentNumber ASC")
    private List<Installment> installments = new ArrayList<>();

    @OneToMany(mappedBy = "customerOrder", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<CustomerOrderItem> items = new ArrayList<>();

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

    public PaymentStatus computeStatus(LocalDate today) {
        if (installments == null || installments.isEmpty()) {
            return PaymentStatus.PENDING;
        }
        boolean hasOverdue = false;
        boolean allPaid = true;
        for (Installment installment : installments) {
            PaymentStatus status = installment.computeStatus(today);
            if (status == PaymentStatus.OVERDUE) {
                hasOverdue = true;
            }
            if (status != PaymentStatus.PAID) {
                allPaid = false;
            }
        }
        if (hasOverdue) {
            return PaymentStatus.OVERDUE;
        }
        return allPaid ? PaymentStatus.PAID : PaymentStatus.PENDING;
    }

    public Long getId() { return id; }
    public BrandOrder getBrandOrder() { return brandOrder; }
    public void setBrandOrder(BrandOrder brandOrder) { this.brandOrder = brandOrder; }
    public Customer getCustomer() { return customer; }
    public void setCustomer(Customer customer) { this.customer = customer; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }
    public Integer getInstallmentsCount() { return installmentsCount; }
    public void setInstallmentsCount(Integer installmentsCount) { this.installmentsCount = installmentsCount; }
    public List<Installment> getInstallments() { return installments; }
    public List<CustomerOrderItem> getItems() { return items; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
}
