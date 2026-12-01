package com.example.lostlink.controller;

import com.example.lostlink.service.EmailService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class EmailController {

    private final EmailService emailService;

    public EmailController(EmailService emailService) {
        this.emailService = emailService;
    }

    @PostMapping("/claim")
    public ResponseEntity<?> sendClaimEmail(
            @RequestBody Map<String, String> request) {

        String email = request.get("email");
        String itemName = request.get("itemName");
        String status = request.get("status");

        if (email == null || itemName == null || status == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Missing required fields."));
        }

        emailService.sendClaimNotification(email, itemName, status);

        return ResponseEntity.ok(
                Map.of("message", "Notification sent.")
        );
    }
}