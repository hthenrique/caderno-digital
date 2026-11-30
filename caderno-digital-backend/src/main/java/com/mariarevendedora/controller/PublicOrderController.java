package com.mariarevendedora.controller;

import com.mariarevendedora.dto.publicview.PublicCustomerLookupResponse;
import com.mariarevendedora.service.PublicLookupService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
public class PublicOrderController {

    private final PublicLookupService publicLookupService;

    public PublicOrderController(PublicLookupService publicLookupService) {
        this.publicLookupService = publicLookupService;
    }

    @GetMapping("/orders")
    public ResponseEntity<PublicCustomerLookupResponse> lookupOrders(@RequestParam("query") String query) {
        return ResponseEntity.ok(publicLookupService.lookupByPhoneOrCpf(query));
    }
}
