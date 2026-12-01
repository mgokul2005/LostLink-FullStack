package com.example.lostlink.controller;

import java.util.List;
import java.util.Map;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.example.lostlink.model.Claim;
import com.example.lostlink.security.AuthUser;
import com.example.lostlink.service.ClaimService;

@RestController
@RequestMapping("/api/claims")
public class ClaimController {

    private final ClaimService service;

    public ClaimController(ClaimService service) {
        this.service = service;
    }

    @PostMapping
    public Claim submitClaim(@RequestBody Claim claim, @AuthenticationPrincipal AuthUser user) {
        return service.submitClaim(claim, user);
    }

    @GetMapping("/mine")
    public List<Claim> getMyClaims(@AuthenticationPrincipal AuthUser user) {
        return service.getMyClaims(user);
    }

    // admin only (see SecurityConfig)
    @GetMapping
    public List<Claim> getAllClaims() {
        return service.getAllClaims();
    }

    @GetMapping("/item/{itemId}")
    public List<Claim> getClaimsByItemId(@PathVariable Long itemId) {
        return service.getClaimsByItemId(itemId);
    }

    @PutMapping("/{id}/status")
    public Claim updateClaimStatus(@PathVariable Long id, @RequestParam String status) {
        return service.updateClaimStatus(id, status);
    }

    @DeleteMapping("/{id}")
    public Map<String, String> deleteClaim(@PathVariable Long id) {
        service.deleteClaim(id);
        return Map.of("message", "Claim deleted successfully");
    }
}
