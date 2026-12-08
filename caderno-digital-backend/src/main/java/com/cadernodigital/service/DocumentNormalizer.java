package com.cadernodigital.service;

import com.cadernodigital.exception.BusinessException;
import org.springframework.stereotype.Component;

@Component
public class DocumentNormalizer {

    public String digitsOnly(String raw) {
        if (raw == null) {
            return "";
        }
        return raw.replaceAll("\\D", "");
    }

    public String normalizePhone(String rawPhone) {
        String digits = digitsOnly(rawPhone);
        if (digits.length() > 11 && digits.startsWith("55")) {
            digits = digits.substring(2);
        }
        if (digits.length() > 10 && digits.startsWith("0")) {
            digits = digits.substring(1);
        }
        if (digits.length() < 10 || digits.length() > 11) {
            throw new BusinessException("Celular deve conter DDD + número (10 ou 11 dígitos)");
        }
        return digits;
    }

    public String normalizeOptionalCpf(String rawCpf) {
        if (rawCpf == null || rawCpf.isBlank()) {
            return null;
        }
        String digits = digitsOnly(rawCpf);
        if (digits.isEmpty()) {
            return null;
        }
        if (digits.length() != 11) {
            throw new BusinessException("CPF deve conter exatamente 11 dígitos");
        }
        return digits;
    }
}
