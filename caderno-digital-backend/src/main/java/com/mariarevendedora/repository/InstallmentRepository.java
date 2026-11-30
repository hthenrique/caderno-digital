package com.mariarevendedora.repository;

import com.mariarevendedora.domain.entity.Installment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.time.LocalDate;

public interface InstallmentRepository extends JpaRepository<Installment, Long> {

    @Query("SELECT COALESCE(SUM(i.amount), 0) FROM Installment i WHERE i.paidAt IS NOT NULL")
    BigDecimal sumPaidAmount();

    @Query("SELECT COALESCE(SUM(i.amount), 0) FROM Installment i WHERE i.paidAt IS NULL")
    BigDecimal sumUnpaidAmount();

    @Query("SELECT COUNT(i) FROM Installment i WHERE i.paidAt IS NULL AND i.dueDate < :today")
    long countOverdue(LocalDate today);

    @Query("SELECT COALESCE(SUM(i.amount), 0) FROM Installment i WHERE i.paidAt IS NULL AND i.dueDate < :today")
    BigDecimal sumOverdueAmount(LocalDate today);

    @Query("SELECT COUNT(DISTINCT i.customerOrder.customer.id) FROM Installment i WHERE i.paidAt IS NULL")
    long countCustomersWithPendingInstallments();
}
