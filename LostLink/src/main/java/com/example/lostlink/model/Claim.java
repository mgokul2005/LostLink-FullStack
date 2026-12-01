package com.example.lostlink.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "claim")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Claim {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long itemId;

    // copied from the item when the claim is created, so lists can show it
    private String itemName;

    private String claimantName;
    private String claimantEmail;

    @Column(length = 2000)
    private String message;

    // PENDING, APPROVED or REJECTED
    private String status;

    private LocalDateTime claimDate;
}
