package com.cadernodigital.service;

import com.cadernodigital.domain.entity.CustomerOrder;
import com.cadernodigital.domain.entity.Installment;
import com.cadernodigital.domain.enums.PaymentStatus;
import com.cadernodigital.exception.BusinessException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

class BusinessLogicTest {

    private final DocumentNormalizer normalizer = new DocumentNormalizer();

    @Test
    void shouldNormalizePhoneAndCpfRemovingFormatting() {
        assertEquals("11987654321", normalizer.normalizePhone("(11) 98765-4321"));
        assertEquals("11987654321", normalizer.normalizePhone("+55 11 98765-4321"));
        assertEquals("11987654321", normalizer.normalizePhone("011 98765-4321"));
        assertEquals("1133334444", normalizer.normalizePhone("+55 (11) 3333-4444"));
        assertEquals("12345678901", normalizer.normalizeOptionalCpf("123.456.789-01"));
        assertNull(normalizer.normalizeOptionalCpf("   "));
    }

    @Test
    void shouldRejectInvalidPhoneLength() {
        assertThrows(BusinessException.class, () -> normalizer.normalizePhone("11999"));
    }

    @Test
    void shouldComputeInstallmentAndOrderStatusesDynamically() {
        LocalDate today = LocalDate.of(2026, 11, 29);

        Installment paid = new Installment();
        paid.setAmount(new BigDecimal("50.00"));
        paid.setDueDate(today.minusDays(10));
        paid.setPaidAt(today.minusDays(5));
        assertEquals(PaymentStatus.PAID, paid.computeStatus(today));

        Installment pending = new Installment();
        pending.setAmount(new BigDecimal("50.00"));
        pending.setDueDate(today.plusDays(5));
        assertEquals(PaymentStatus.PENDING, pending.computeStatus(today));

        Installment overdue = new Installment();
        overdue.setAmount(new BigDecimal("50.00"));
        overdue.setDueDate(today.minusDays(1));
        assertEquals(PaymentStatus.OVERDUE, overdue.computeStatus(today));

        CustomerOrder order = new CustomerOrder();
        order.getInstallments().add(paid);
        order.getInstallments().add(pending);
        assertEquals(PaymentStatus.PENDING, order.computeStatus(today));

        order.getInstallments().add(overdue);
        assertEquals(PaymentStatus.OVERDUE, order.computeStatus(today));
    }
}
