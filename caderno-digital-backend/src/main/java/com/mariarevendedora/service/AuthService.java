package com.mariarevendedora.service;

import com.mariarevendedora.domain.entity.AdminUser;
import com.mariarevendedora.dto.auth.LoginRequest;
import com.mariarevendedora.dto.auth.LoginResponse;
import com.mariarevendedora.dto.auth.SetupAdminRequest;
import com.mariarevendedora.dto.auth.SetupStatusResponse;
import com.mariarevendedora.exception.BusinessException;
import com.mariarevendedora.repository.AdminUserRepository;
import com.mariarevendedora.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AdminUserRepository adminUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            AdminUserRepository adminUserRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.adminUserRepository = adminUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public LoginResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        AdminUser admin = adminUserRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new BusinessException("Credenciais inválidas", HttpStatus.UNAUTHORIZED));

        if (!passwordEncoder.matches(request.password(), admin.getPasswordHash())) {
            throw new BusinessException("Credenciais inválidas", HttpStatus.UNAUTHORIZED);
        }

        String token = jwtService.generateToken(admin.getEmail());
        return new LoginResponse(token, admin.getEmail());
    }

    public SetupStatusResponse getSetupStatus() {
        return new SetupStatusResponse(adminUserRepository.count() > 0);
    }

    @Transactional
    public LoginResponse setupAdmin(SetupAdminRequest request) {
        if (adminUserRepository.count() > 0) {
            throw new BusinessException(
                    "Administrador já configurado. Alterações ou exclusões só podem ser feitas diretamente no banco de dados.",
                    HttpStatus.CONFLICT
            );
        }

        String email = request.email().trim().toLowerCase();
        AdminUser admin = new AdminUser();
        admin.setEmail(email);
        admin.setPasswordHash(passwordEncoder.encode(request.password()));
        adminUserRepository.save(admin);

        String token = jwtService.generateToken(admin.getEmail());
        return new LoginResponse(token, admin.getEmail());
    }
}
