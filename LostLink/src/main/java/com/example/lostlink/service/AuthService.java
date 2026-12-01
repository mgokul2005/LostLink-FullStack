package com.example.lostlink.service;

import java.time.LocalDateTime;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.example.lostlink.dto.AuthResponse;
import com.example.lostlink.dto.LoginRequest;
import com.example.lostlink.dto.RegisterRequest;
import com.example.lostlink.exception.UnauthorizedException;
import com.example.lostlink.model.User;
import com.example.lostlink.repository.UserRepository;
import com.example.lostlink.security.AuthUser;
import com.example.lostlink.security.TokenService;

@Service
public class AuthService {

    private static final Pattern EMAIL =
            Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final TokenService tokens;

    public AuthService(UserRepository users, PasswordEncoder encoder, TokenService tokens) {
        this.users = users;
        this.encoder = encoder;
        this.tokens = tokens;
    }

    public AuthResponse register(RegisterRequest request) {
        if (request == null
                || isBlank(request.fullName())
                || isBlank(request.email())
                || isBlank(request.password())) {
            throw new IllegalArgumentException("Name, email and password are required.");
        }

        String email = request.email().trim().toLowerCase();

        if (!EMAIL.matcher(email).matches()) {
            throw new IllegalArgumentException("Please enter a valid email address.");
        }

        if (request.password().length() < 6) {
            throw new IllegalArgumentException("Password must be at least 6 characters.");
        }

        if (users.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("An account with this email already exists.");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPasswordHash(encoder.encode(request.password()));
        user.setRole("USER");
        user.setCreatedAt(LocalDateTime.now());

        return toResponse(users.save(user));
    }

    public AuthResponse login(LoginRequest request) {
        if (request == null || isBlank(request.email()) || isBlank(request.password())) {
            throw new IllegalArgumentException("Email and password are required.");
        }

        User user = users.findByEmailIgnoreCase(request.email().trim())
                .filter(found -> encoder.matches(request.password(), found.getPasswordHash()))
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password."));

        return toResponse(user);
    }

    public AuthResponse signInWithGoogle(String email, String name) {
        String cleanEmail = email.trim().toLowerCase();

        User user = users.findByEmailIgnoreCase(cleanEmail).orElseGet(() -> {
            User created = new User();
            created.setFullName(isBlank(name)
                    ? cleanEmail.substring(0, cleanEmail.indexOf('@'))
                    : name.trim());
            created.setEmail(cleanEmail);
            // Google users never type a password; store an unusable random one.
            created.setPasswordHash(encoder.encode(UUID.randomUUID().toString()));
            created.setRole("USER");
            created.setCreatedAt(LocalDateTime.now());
            return users.save(created);
        });

        return toResponse(user);
    }

    private AuthResponse toResponse(User user) {
        return new AuthResponse(
                tokens.create(user.getId()),
                new AuthUser(user.getId(), user.getEmail(), user.getFullName(), user.getRole()));
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
