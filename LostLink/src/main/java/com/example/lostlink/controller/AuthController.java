package com.example.lostlink.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.example.lostlink.dto.AuthResponse;
import com.example.lostlink.dto.GoogleLoginRequest;
import com.example.lostlink.dto.LoginRequest;
import com.example.lostlink.dto.RegisterRequest;
import com.example.lostlink.security.AuthUser;
import com.example.lostlink.service.AuthService;
import com.example.lostlink.service.GoogleAuthService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService service;
    private final GoogleAuthService googleService;

    public AuthController(AuthService service, GoogleAuthService googleService) {
        this.service = service;
        this.googleService = googleService;
    }

    @PostMapping("/register")
    public AuthResponse register(@RequestBody RegisterRequest request) {
        return service.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@RequestBody LoginRequest request) {
        return service.login(request);
    }

    @PostMapping("/google")
    public AuthResponse google(@RequestBody GoogleLoginRequest request) {
        return googleService.login(request);
    }

    @GetMapping("/me")
    public AuthUser me(@AuthenticationPrincipal AuthUser user) {
        return user;
    }
}
