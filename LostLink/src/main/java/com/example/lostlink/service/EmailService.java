package com.example.lostlink.service;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.example.lostlink.exception.IntegrationUnavailableException;

@Service
public class EmailService {

    private final JavaMailSender mailSender;
    private final boolean configured;

    public EmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${spring.mail.username:}") String username,
            @Value("${spring.mail.password:}") String password) {

        this.mailSender = mailSenderProvider.getIfAvailable();
        this.configured = this.mailSender != null
                && StringUtils.hasText(username)
                && StringUtils.hasText(password);
    }

    public void sendClaimNotification(
            String recipient,
            String itemName,
            String status) {

        if (!configured) {
            throw new IntegrationUnavailableException(
                    "Email notifications are unavailable. Configure MAIL_USERNAME "
                            + "and MAIL_APP_PASSWORD.");
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(recipient);
        message.setSubject("LostLink claim update");
        String outcome = switch (status.toUpperCase()) {
            case "APPROVED" -> "Good news! Your claim was approved. "
                    + "Please reply to this email to arrange collecting your item.";
            case "REJECTED" -> "Unfortunately we could not verify this claim. "
                    + "You can send a new claim with more identifying details.";
            default -> "Your claim is being reviewed.";
        };

        message.setText(
                "Hello,\n\nYour claim for \"" + itemName + "\" has been updated.\n"
                + "Status: " + status + "\n\n" + outcome + "\n\n- LostLink Team"
        );

        mailSender.send(message);
    }
}