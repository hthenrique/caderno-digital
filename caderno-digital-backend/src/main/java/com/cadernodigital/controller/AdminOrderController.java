package com.cadernodigital.controller;

import com.cadernodigital.dto.admin.BrandOrderResponse;
import com.cadernodigital.dto.admin.CreateBrandOrderRequest;
import com.cadernodigital.dto.admin.ExtractedInvoiceResponse;
import com.cadernodigital.service.InvoiceExtractionService;
import com.cadernodigital.service.OrderService;
import com.cadernodigital.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

    private final OrderService orderService;
    private final InvoiceExtractionService invoiceExtractionService;
    private final ProductService productService;

    public AdminOrderController(
            OrderService orderService,
            InvoiceExtractionService invoiceExtractionService,
            ProductService productService
    ) {
        this.orderService = orderService;
        this.invoiceExtractionService = invoiceExtractionService;
        this.productService = productService;
    }

    @GetMapping
    public ResponseEntity<List<BrandOrderResponse>> listAll() {
        return ResponseEntity.ok(orderService.findAll());
    }

    @PostMapping(value = "/extract-from-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ExtractedInvoiceResponse> extractFromImage(@RequestParam("file") MultipartFile file) {
        ExtractedInvoiceResponse extracted = invoiceExtractionService.extractFromFile(file);
        productService.upsertFromExtractedItems(extracted.items());
        return ResponseEntity.ok(extracted);
    }

    @PostMapping
    public ResponseEntity<BrandOrderResponse> create(@Valid @RequestBody CreateBrandOrderRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.create(request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        orderService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
