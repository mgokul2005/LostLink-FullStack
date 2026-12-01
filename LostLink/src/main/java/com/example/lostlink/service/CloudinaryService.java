package com.example.lostlink.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.util.StringUtils;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

import com.example.lostlink.exception.IntegrationUnavailableException;

@Service
public class CloudinaryService {

    private final Cloudinary cloudinary;
    private final boolean configured;

    public CloudinaryService(
            @Value("${cloudinary.cloud-name:}") String cloudName,
            @Value("${cloudinary.api-key:}") String apiKey,
            @Value("${cloudinary.api-secret:}") String apiSecret) {

        this.configured = StringUtils.hasText(cloudName)
                && StringUtils.hasText(apiKey)
                && StringUtils.hasText(apiSecret);
        this.cloudinary = configured
                ? new Cloudinary(ObjectUtils.asMap(
                        "cloud_name", cloudName,
                        "api_key", apiKey,
                        "api_secret", apiSecret))
                : null;
    }

    public String uploadImage(MultipartFile file) throws Exception {
        if (!configured) {
            throw new IntegrationUnavailableException(
                    "Image upload is unavailable. Configure CLOUDINARY_CLOUD_NAME, "
                            + "CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.");
        }

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select an image.");
        }

        String contentType = file.getContentType();

        if (contentType == null || !contentType.startsWith("image/")) {
            throw new IllegalArgumentException("Only image files are allowed.");
        }

        try {
            Map<?, ?> result = cloudinary.uploader().upload(
                    file.getBytes(),
                    ObjectUtils.asMap("folder", "lostlink")
            );

            return result.get("secure_url").toString();
        } catch (Exception ex) {
            String reason = ex.getMessage() == null
                    ? ex.getClass().getSimpleName()
                    : ex.getMessage();
            if (reason.length() > 150) {
                reason = reason.substring(0, 150);
            }
            System.err.println("Cloudinary upload failed: " + ex.getClass().getName() + " - " + reason);
            throw new IntegrationUnavailableException("Image upload failed: " + reason);
        }
    }
}