package com.example.lostlink.security;

import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import com.example.lostlink.model.User;
import com.example.lostlink.repository.UserRepository;

/** Creates the first admin account on startup (change the password in production). */
@Component
public class AdminSeeder implements CommandLineRunner {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final String adminEmail;
    private final String adminPassword;

    public AdminSeeder(
            UserRepository users,
            PasswordEncoder encoder,
            @Value("${app.admin-email:admin@lostlink.com}") String adminEmail,
            @Value("${app.admin-password:}") String adminPassword) {
        this.users = users;
        this.encoder = encoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
    }

    @Override
    public void run(String... args) {
        if (!StringUtils.hasText(adminPassword)
                || users.existsByEmailIgnoreCase(adminEmail)) {
            return;
        }

        User admin = new User();
        admin.setFullName("LostLink Admin");
        admin.setEmail(adminEmail.trim().toLowerCase());
        admin.setPasswordHash(encoder.encode(adminPassword));
        admin.setRole("ADMIN");
        admin.setCreatedAt(LocalDateTime.now());
        users.save(admin);
    }
}
