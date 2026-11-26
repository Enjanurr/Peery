package com.peery.app.service;

import com.peery.app.dto.AuthResponse;
import com.peery.app.dto.LoginRequest;
import com.peery.app.dto.RegisterRequest;
import com.peery.app.dto.UserResponse;
import com.peery.app.entity.RoleEntity;
import com.peery.app.entity.UserEntity;
import com.peery.app.exception.ApiException;
import com.peery.app.repository.UserRepository;
import com.peery.app.security.JwtTokenProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;

@Service
public class AuthService {

    private static final int MAX_PASSWORD_BYTES = 72; // BCrypt hard limit

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;
    private final String instructorInviteCode;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtTokenProvider tokenProvider,
                       @Value("${app.instructor-invite-code}") String instructorInviteCode) {
        if (instructorInviteCode == null || instructorInviteCode.isBlank()) {
            throw new IllegalStateException("app.instructor-invite-code must not be blank");
        }
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.tokenProvider = tokenProvider;
        this.instructorInviteCode = instructorInviteCode;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());

        // Anyone can call this endpoint, so instructor accounts need the invite code.
        if (request.role() == RoleEntity.INSTRUCTOR && !isValidInviteCode(request.inviteCode())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "INVALID_INVITE_CODE",
                    "A valid instructor invite code is required");
        }

        if (request.password().getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PASSWORD_TOO_LONG",
                    "Password is too long (72 bytes maximum)");
        }

        if (userRepository.existsByEmail(email)) {
            throw emailTaken();
        }

        UserEntity user = new UserEntity(
                email,
                passwordEncoder.encode(request.password()),
                request.fullName().trim(),
                request.role());

        try {
            user = userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            // Two simultaneous sign-ups: the unique constraint is the final guard.
            throw emailTaken();
        }

        return buildResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = normalizeEmail(request.email());

        if (request.password().getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES) {
            throw new BadCredentialsException("Invalid credentials");
        }

        // Throws BadCredentialsException for unknown email or wrong password.
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.password()));

        UserEntity user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));

        return buildResponse(user);
    }

    private AuthResponse buildResponse(UserEntity user) {
        String token = tokenProvider.generateToken(user.getId(), user.getEmail(), user.getRole());
        return new AuthResponse(token, "Bearer", tokenProvider.getExpirationSeconds(), UserResponse.from(user));
    }

    private boolean isValidInviteCode(String provided) {
        if (provided == null || provided.isBlank()) {
            return false;
        }
        // Constant-time comparison
        return MessageDigest.isEqual(
                provided.getBytes(StandardCharsets.UTF_8),
                instructorInviteCode.getBytes(StandardCharsets.UTF_8));
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static ApiException emailTaken() {
        return new ApiException(HttpStatus.CONFLICT, "EMAIL_ALREADY_EXISTS",
                "An account with this email already exists");
    }
}