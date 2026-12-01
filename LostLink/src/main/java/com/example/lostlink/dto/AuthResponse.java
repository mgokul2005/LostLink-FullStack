package com.example.lostlink.dto;

import com.example.lostlink.security.AuthUser;

public record AuthResponse(String token, AuthUser user) {
}
