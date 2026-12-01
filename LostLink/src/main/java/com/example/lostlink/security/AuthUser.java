package com.example.lostlink.security;

/** The signed-in user, available in controllers through @AuthenticationPrincipal. */
public record AuthUser(Long id, String email, String fullName, String role) {

    public boolean isAdmin() {
        return "ADMIN".equals(role);
    }
}
