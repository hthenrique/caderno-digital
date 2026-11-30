package com.cadernodigital.controller;

import com.cadernodigital.dto.auth.LoginRequest;
import com.cadernodigital.dto.auth.LoginResponse;
import com.cadernodigital.dto.auth.SetupAdminRequest;
import com.cadernodigital.dto.auth.SetupStatusResponse;
import com.cadernodigital.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/setup-status")
    public ResponseEntity<SetupStatusResponse> getSetupStatus() {
        return ResponseEntity.ok(authService.getSetupStatus());
    }

    @PostMapping("/setup")
    public ResponseEntity<LoginResponse> setupAdmin(@Valid @RequestBody SetupAdminRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.setupAdmin(request));
    }
}
