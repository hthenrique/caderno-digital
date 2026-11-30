package com.mariarevendedora.controller;

import com.mariarevendedora.dto.admin.InstallmentResponse;
import com.mariarevendedora.dto.admin.UpdateInstallmentRequest;
import com.mariarevendedora.service.InstallmentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/installments")
public class AdminInstallmentController {

    private final InstallmentService installmentService;

    public AdminInstallmentController(InstallmentService installmentService) {
        this.installmentService = installmentService;
    }

    @PatchMapping("/{id}/pay")
    public ResponseEntity<InstallmentResponse> markAsPaid(@PathVariable Long id) {
        return ResponseEntity.ok(installmentService.markAsPaid(id));
    }

    @PatchMapping("/{id}/unpay")
    public ResponseEntity<InstallmentResponse> markAsPending(@PathVariable Long id) {
        return ResponseEntity.ok(installmentService.markAsPending(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<InstallmentResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateInstallmentRequest request
    ) {
        return ResponseEntity.ok(installmentService.update(id, request));
    }
}
