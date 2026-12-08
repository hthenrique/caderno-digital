package com.cadernodigital.service;

import com.cadernodigital.domain.entity.AdminUser;
import com.cadernodigital.dto.auth.LoginRequest;
import com.cadernodigital.dto.auth.LoginResponse;
import com.cadernodigital.dto.auth.SetupAdminRequest;
import com.cadernodigital.dto.auth.SetupStatusResponse;
import com.cadernodigital.exception.BusinessException;
import com.cadernodigital.repository.AdminUserRepository;
import com.cadernodigital.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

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
                .orElseThrow(() -> {
                    log.warn("Tentativa de login falhou (usuário não encontrado): email={}", email);
                    return new BusinessException("Credenciais inválidas", HttpStatus.UNAUTHORIZED);
                });

        if (!passwordEncoder.matches(request.password(), admin.getPasswordHash())) {
            log.warn("Tentativa de login falhou (senha incorreta): email={}", email);
            throw new BusinessException("Credenciais inválidas", HttpStatus.UNAUTHORIZED);
        }

        String token = jwtService.generateToken(admin.getEmail());
        log.info("Login realizado com sucesso: admin={}", admin.getEmail());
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
        log.info("Administrador inicial cadastrado: admin={}", admin.getEmail());
        return new LoginResponse(token, admin.getEmail());
    }
}
