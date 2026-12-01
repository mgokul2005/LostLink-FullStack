package com.example.lostlink.security;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Creates and checks signed login tokens (HMAC-SHA256), so no extra JWT
 * library is needed. Token format: base64url(userId.expiry).signature
 */
@Service
public class TokenService {

    private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder DECODER = Base64.getUrlDecoder();

    private final byte[] secret;
    private final long ttlSeconds;

    public TokenService(
            @Value("${app.token-secret}") String secret,
            @Value("${app.token-ttl-hours:24}") long ttlHours) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException(
                    "APP_TOKEN_SECRET must contain at least 32 UTF-8 bytes.");
        }
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
        this.ttlSeconds = ttlHours * 3600;
    }

    public String create(Long userId) {
        long expiry = Instant.now().getEpochSecond() + ttlSeconds;
        String payload = ENCODER.encodeToString(
                (userId + "." + expiry).getBytes(StandardCharsets.UTF_8));
        return payload + "." + sign(payload);
    }

    /** Returns the user id when the token is genuine and not expired. */
    public Optional<Long> verify(String token) {
        if (token == null) {
            return Optional.empty();
        }

        int dot = token.lastIndexOf('.');
        if (dot <= 0) {
            return Optional.empty();
        }

        String payload = token.substring(0, dot);
        String signature = token.substring(dot + 1);

        if (!MessageDigest.isEqual(
                sign(payload).getBytes(StandardCharsets.UTF_8),
                signature.getBytes(StandardCharsets.UTF_8))) {
            return Optional.empty();
        }

        try {
            String[] parts = new String(DECODER.decode(payload), StandardCharsets.UTF_8)
                    .split("\\.");
            long expiry = Long.parseLong(parts[1]);

            if (Instant.now().getEpochSecond() > expiry) {
                return Optional.empty();
            }

            return Optional.of(Long.parseLong(parts[0]));
        } catch (RuntimeException ex) {
            return Optional.empty();
        }
    }

    private String sign(String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return ENCODER.encodeToString(
                    mac.doFinal(value.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Could not sign token", ex);
        }
    }
}
