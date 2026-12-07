package com.daybuilder.security;

import com.daybuilder.model.User;
import com.daybuilder.repository.UserRepository;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.List;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String authorization = request.getHeader("Authorization");

        if (authorization != null &&
                authorization.startsWith("Bearer ")) {

            String token = authorization.substring(7);

            try {
                Claims claims = jwtService.validateToken(token);

                String userId = claims.getSubject();
                String role = claims.get("role", String.class);

                if (userId == null || userId.isBlank()
                        || role == null || role.isBlank()) {
                    throw new IllegalArgumentException(
                        "Missing required JWT claims"
                    );
                }

                // Check the account's current status and role.
                User user = userRepository.findById(Long.valueOf(userId))
                    .orElseThrow(() ->
                        new IllegalArgumentException("Account not found"));

                if (!user.isActive()) {
                    throw new IllegalArgumentException(
                        "Account is inactive"
                    );
                }

                // Require a fresh sign-in after a role change.
                if (!user.getRole().name().equals(role)) {
                    throw new IllegalArgumentException(
                        "Account permissions have changed"
                    );
                }

                var authorities = List.of(
                    new SimpleGrantedAuthority(
                        "ROLE_" + user.getRole().name()
                    )
                );

                var authentication =
                    new UsernamePasswordAuthenticationToken(
                        userId,
                        null,
                        authorities
                    );

                SecurityContextHolder.getContext()
                    .setAuthentication(authentication);

            } catch (JwtException | IllegalArgumentException e) {
                SecurityContextHolder.clearContext();

                response.sendError(
                    HttpServletResponse.SC_UNAUTHORIZED,
                    "Invalid or expired session"
                );
                return;
            }
        }

        filterChain.doFilter(request, response);
    }
}
