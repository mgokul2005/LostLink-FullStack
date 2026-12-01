package com.example.lostlink.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.lostlink.model.Claim;

public interface ClaimRepository extends JpaRepository<Claim, Long> {

    List<Claim> findByItemId(Long itemId);

    List<Claim> findByClaimantEmailIgnoreCaseOrderByIdDesc(String claimantEmail);

    boolean existsByItemIdAndClaimantEmailIgnoreCase(Long itemId, String claimantEmail);

    long countByStatusIgnoreCase(String status);
}
