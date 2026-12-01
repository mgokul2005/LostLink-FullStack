package com.example.lostlink.service;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import com.example.lostlink.dto.AuthResponse;
import com.example.lostlink.dto.GoogleLoginRequest;
import com.example.lostlink.exception.IntegrationUnavailableException;
import com.example.lostlink.exception.UnauthorizedException;

/**
 * Signs a user in with a Google ID token (the "Sign in with Google" button).
 * Only the public Client ID is needed - no client secret.
 */
@Service
public class GoogleAuthService {

    private final RestClient restClient = RestClient.builder().build();
    private final String clientId;
    private final AuthService authService;

    public GoogleAuthService(
            @Value("${GOOGLE_CLIENT_ID:}") String clientId,
            AuthService authService) {

        this.clientId = clientId;
        this.authService = authService;
    }

    public AuthResponse login(GoogleLoginRequest request) {
        if (clientId == null || clientId.isBlank()) {
            throw new IntegrationUnavailableException(
                    "Google sign-in is not configured. Set the GOOGLE_CLIENT_ID environment variable to enable it.");
        }

        if (request == null || request.credential() == null || request.credential().isBlank()) {
            throw new IllegalArgumentException("Google credential is required.");
        }

        Map<String, Object> claims;

        try {
            claims = restClient.get()
                    .uri("https://oauth2.googleapis.com/tokeninfo?id_token={token}",
                            request.credential())
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});
        } catch (RestClientResponseException ex) {
            throw new UnauthorizedException("Google sign-in failed. Please try again.");
        } catch (RestClientException ex) {
            throw new IntegrationUnavailableException(
                    "Could not reach Google. Check your internet connection.");
        }

        if (claims == null) {
            throw new UnauthorizedException("Google sign-in failed. Please try again.");
        }

        String audience = String.valueOf(claims.get("aud"));
        String issuer = String.valueOf(claims.get("iss"));
        String email = claims.get("email") == null ? "" : String.valueOf(claims.get("email"));
        boolean emailVerified = "true".equalsIgnoreCase(String.valueOf(claims.get("email_verified")));
        boolean issuerOk = "accounts.google.com".equals(issuer)
                || "https://accounts.google.com".equals(issuer);

        if (!clientId.equals(audience) || !issuerOk || !emailVerified || email.isBlank()) {
            throw new UnauthorizedException("Google sign-in could not be verified.");
        }

        String name = claims.get("name") == null ? null : String.valueOf(claims.get("name"));

        return authService.signInWithGoogle(email, name);
    }
}
