package com.example.lostlink.service;

import java.util.List;

import com.example.lostlink.model.Claim;
import com.example.lostlink.security.AuthUser;

public interface ClaimService {

    Claim submitClaim(Claim claim, AuthUser user);

    List<Claim> getAllClaims();

    List<Claim> getMyClaims(AuthUser user);

    List<Claim> getClaimsByItemId(Long itemId);

    Claim updateClaimStatus(Long id, String status);

    void deleteClaim(Long id);
}
