package com.cadernodigital.exception;

import com.cadernodigital.security.RequestAuditFilter;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<Map<String, Object>> handleBusiness(BusinessException ex, HttpServletRequest request) {
        request.setAttribute(RequestAuditFilter.ERROR_MESSAGE_ATTR, ex.getMessage());
        log.warn("Erro de negócio [status={}] em {} {} por {}: {}",
                ex.getStatus().value(),
                request.getMethod(),
                request.getRequestURI(),
                RequestAuditFilter.resolveActor(request),
                ex.getMessage());
        return buildResponse(ex.getStatus(), ex.getMessage(), null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex, HttpServletRequest request) {
        Map<String, String> errors = new HashMap<>();
        for (FieldError fieldError : ex.getBindingResult().getFieldErrors()) {
            errors.put(fieldError.getField(), fieldError.getDefaultMessage());
        }
        request.setAttribute(RequestAuditFilter.ERROR_MESSAGE_ATTR, "Dados inválidos: " + errors);
        log.warn("Erro de validação [status=400] em {} {} por {}: {}",
                request.getMethod(),
                request.getRequestURI(),
                RequestAuditFilter.resolveActor(request),
                errors);
        return buildResponse(HttpStatus.BAD_REQUEST, "Dados inválidos", errors);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> handleMalformedBody(HttpMessageNotReadableException ex, HttpServletRequest request) {
        String message = "Corpo da requisição inválido";
        request.setAttribute(RequestAuditFilter.ERROR_MESSAGE_ATTR, message);
        log.warn("Erro de leitura do JSON [status=400] em {} {} por {}: {}",
                request.getMethod(),
                request.getRequestURI(),
                RequestAuditFilter.resolveActor(request),
                ex.getMessage());
        return buildResponse(HttpStatus.BAD_REQUEST, message, null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleUnexpected(Exception ex, HttpServletRequest request) {
        request.setAttribute(RequestAuditFilter.ERROR_MESSAGE_ATTR, ex.getClass().getSimpleName() + ": " + ex.getMessage());
        log.error("Erro inesperado [status=500] em {} {} por {}: {}",
                request.getMethod(),
                request.getRequestURI(),
                RequestAuditFilter.resolveActor(request),
                ex.getMessage(),
                ex);
        return buildResponse(HttpStatus.INTERNAL_SERVER_ERROR, "Erro interno no servidor", null);
    }

    private ResponseEntity<Map<String, Object>> buildResponse(
            HttpStatus status,
            String message,
            Map<String, String> fieldErrors
    ) {
        Map<String, Object> body = new HashMap<>();
        body.put("timestamp", OffsetDateTime.now().toString());
        body.put("status", status.value());
        body.put("message", message);
        if (fieldErrors != null) {
            body.put("errors", fieldErrors);
        }
        return ResponseEntity.status(status).body(body);
    }
}
