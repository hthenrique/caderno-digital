package com.cadernodigital.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

public class RequestAuditFilter extends OncePerRequestFilter {

    public static final String ERROR_MESSAGE_ATTR = "audit.errorMessage";
    public static final String ACTOR_ATTR = "audit.actor";
    private static final Logger log = LoggerFactory.getLogger(RequestAuditFilter.class);

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String uri = request.getRequestURI();
        return "OPTIONS".equalsIgnoreCase(request.getMethod()) || "/api/health".equals(uri);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        long startTime = System.currentTimeMillis();
        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = System.currentTimeMillis() - startTime;
            int status = response.getStatus();
            String actor = resolveActor(request);
            String clientIp = resolveClientIp(request);
            Object errorAttr = request.getAttribute(ERROR_MESSAGE_ATTR);
            String errorSuffix = errorAttr != null ? " | erro=" + errorAttr : "";

            if (status >= 500) {
                log.error("OPERACAO {} {} | status={} | por={} | ip={} | tempo={}ms{}",
                        request.getMethod(), request.getRequestURI(), status, actor, clientIp, durationMs, errorSuffix);
            } else if (status >= 400) {
                log.warn("OPERACAO {} {} | status={} | por={} | ip={} | tempo={}ms{}",
                        request.getMethod(), request.getRequestURI(), status, actor, clientIp, durationMs, errorSuffix);
            } else {
                log.info("OPERACAO {} {} | status={} | por={} | ip={} | tempo={}ms",
                        request.getMethod(), request.getRequestURI(), status, actor, clientIp, durationMs);
            }
        }
    }

    public static String resolveActor(HttpServletRequest request) {
        if (request != null) {
            Object customActor = request.getAttribute(ACTOR_ATTR);
            if (customActor instanceof String actorStr && !actorStr.isBlank()) {
                return actorStr;
            }
            if (request.getRequestURI().startsWith("/api/public/")) {
                String query = request.getParameter("query");
                if (query != null && !query.isBlank()) {
                    return "cliente (consulta=" + query.trim() + ")";
                }
                return "cliente (consulta publica)";
            }
        }
        return resolveActor();
    }

    public static String resolveActor() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && !(auth instanceof AnonymousAuthenticationToken)) {
            return auth.getName();
        }
        return "anonymous";
    }

    public static String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
