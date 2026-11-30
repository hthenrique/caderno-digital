package com.mariarevendedora.controller;

import com.mariarevendedora.dto.admin.BrandGroupRequest;
import com.mariarevendedora.dto.admin.BrandGroupResponse;
import com.mariarevendedora.service.BrandGroupService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/brands")
public class AdminBrandGroupController {

    private final BrandGroupService brandGroupService;

    public AdminBrandGroupController(BrandGroupService brandGroupService) {
        this.brandGroupService = brandGroupService;
    }

    @GetMapping
    public ResponseEntity<List<BrandGroupResponse>> listAll(
            @RequestParam(value = "activeOnly", defaultValue = "false") boolean activeOnly
    ) {
        return ResponseEntity.ok(brandGroupService.findAll(activeOnly));
    }

    @PostMapping
    public ResponseEntity<BrandGroupResponse> create(@Valid @RequestBody BrandGroupRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(brandGroupService.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<BrandGroupResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody BrandGroupRequest request
    ) {
        return ResponseEntity.ok(brandGroupService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        brandGroupService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
