package com.example.lostlink.service;

import java.time.LocalDateTime;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.example.lostlink.exception.ResourceNotFoundException;
import com.example.lostlink.model.Claim;
import com.example.lostlink.model.Item;
import com.example.lostlink.repository.ClaimRepository;
import com.example.lostlink.repository.ItemRepository;
import com.example.lostlink.security.AuthUser;

@Service
public class ClaimServiceImpl implements ClaimService {

    private static final Logger log = LoggerFactory.getLogger(ClaimServiceImpl.class);

    private final ClaimRepository repository;
    private final ItemRepository itemRepository;
    private final EmailService emailService;

    public ClaimServiceImpl(
            ClaimRepository repository,
            ItemRepository itemRepository,
            EmailService emailService) {
        this.repository = repository;
        this.itemRepository = itemRepository;
        this.emailService = emailService;
    }

    @Override
    public Claim submitClaim(Claim claim, AuthUser user) {
        if (claim == null || claim.getItemId() == null) {
            throw new IllegalArgumentException("Choose the item you want to claim.");
        }

        if (claim.getMessage() == null || claim.getMessage().isBlank()) {
            throw new IllegalArgumentException("Please add a message to help verify the item.");
        }

        Item item = itemRepository.findById(claim.getItemId())
                .orElseThrow(() -> new ResourceNotFoundException("Item not found"));

        if ("RESOLVED".equalsIgnoreCase(item.getStatus())) {
            throw new IllegalArgumentException("This item has already been returned.");
        }

        if (item.getReportedBy() != null
                && item.getReportedBy().equalsIgnoreCase(user.email())) {
            throw new IllegalArgumentException("You cannot claim your own report.");
        }

        if (repository.existsByItemIdAndClaimantEmailIgnoreCase(item.getId(), user.email())) {
            throw new IllegalArgumentException("You have already sent a claim for this item.");
        }

        // identity comes from the login, not from the request body
        claim.setId(null);
        claim.setItemName(item.getItemName());
        claim.setClaimantEmail(user.email());

        if (claim.getClaimantName() == null || claim.getClaimantName().isBlank()) {
            claim.setClaimantName(user.fullName());
        }

        claim.setClaimDate(LocalDateTime.now());
        claim.setStatus("PENDING");

        return repository.save(claim);
    }

    @Override
    public List<Claim> getAllClaims() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    @Override
    public List<Claim> getMyClaims(AuthUser user) {
        return repository.findByClaimantEmailIgnoreCaseOrderByIdDesc(user.email());
    }

    @Override
    public List<Claim> getClaimsByItemId(Long itemId) {
        return repository.findByItemId(itemId);
    }

    @Override
    public Claim updateClaimStatus(Long id, String status) {
        String value = status == null ? "" : status.trim().toUpperCase();

        if (!value.equals("PENDING") && !value.equals("APPROVED") && !value.equals("REJECTED")) {
            throw new IllegalArgumentException("Status must be PENDING, APPROVED or REJECTED.");
        }

        Claim claim = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Claim not found"));

        claim.setStatus(value);
        Claim saved = repository.save(claim);

        // an approved claim means the item has been returned
        if (value.equals("APPROVED") && claim.getItemId() != null) {
            itemRepository.findById(claim.getItemId()).ifPresent(item -> {
                item.setStatus("RESOLVED");
                itemRepository.save(item);
            });
        }

        // email is best effort: the status change must not fail if mail is not set up
        if (!value.equals("PENDING")) {
            try {
                emailService.sendClaimNotification(
                        claim.getClaimantEmail(),
                        claim.getItemName() == null ? "your item" : claim.getItemName(),
                        value);
            } catch (Exception ex) {
                log.warn("Claim email notification could not be sent.");
            }
        }

        return saved;
    }

    @Override
    public void deleteClaim(Long id) {
        Claim claim = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Claim not found"));

        repository.delete(claim);
    }
}
