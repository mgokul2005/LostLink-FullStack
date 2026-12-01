package com.example.lostlink.security;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.example.lostlink.repository.UserRepository;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            TokenService tokenService,
            UserRepository userRepository,
            CorsConfigurationSource corsSource,
            ObjectProvider<ClientRegistrationRepository> registrations) throws Exception {

        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsSource))
            .sessionManagement(session -> session
                    .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(errors -> errors
                    .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
            .addFilterBefore(
                    new TokenAuthFilter(tokenService, userRepository),
                    UsernamePasswordAuthenticationFilter.class)
            .authorizeHttpRequests(auth -> auth
                    .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                    // sign up / sign in
                    .requestMatchers("/api/auth/register", "/api/auth/login", "/api/auth/google").permitAll()
                    .requestMatchers("/api/auth/me").authenticated()

                    // anyone can browse items
                    .requestMatchers(HttpMethod.GET, "/api/items/mine").authenticated()
                    .requestMatchers(HttpMethod.GET, "/api/items/**").permitAll()

                    // signed-in users report items and send claims
                    .requestMatchers("/api/items/**").authenticated()
                    .requestMatchers(HttpMethod.POST, "/api/claims").authenticated()
                    .requestMatchers(HttpMethod.GET, "/api/claims/mine").authenticated()
                    .requestMatchers("/api/images/**", "/api/matches/**").authenticated()

                    // moderation is admin only
                    .requestMatchers("/api/claims/**", "/api/notifications/**").hasRole("ADMIN")

                    .anyRequest().permitAll()
            );

        if (registrations.getIfAvailable() != null) {
            http.oauth2Login(Customizer.withDefaults());
        }

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors-allowed-origins:http://localhost:5173,http://127.0.0.1:5173}")
            String[] allowedOrigins) {

        CorsConfiguration configuration = new CorsConfiguration();

        String[] origins = allowedOrigins == null
                ? new String[] {"http://localhost:5173", "http://127.0.0.1:5173"}
                : allowedOrigins;

        configuration.setAllowedOrigins(Arrays.asList(origins));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);

        return source;
    }
}
