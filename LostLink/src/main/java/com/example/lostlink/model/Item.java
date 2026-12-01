package com.example.lostlink.model;

import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonIgnore;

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
@Table(name = "item")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Item {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String itemName;

    @Column(length = 2000)
    private String description;

    private String category;
    private String location;
    private LocalDate dateReported;

    // LOST or FOUND
    private String itemType;

    @Column(length = 1000)
    private String imageUrl;

    // OPEN or RESOLVED
    private String status;

    private Double latitude;
    private Double longitude;

    // email of the user who created the report
    @JsonIgnore
    private String reportedBy;
}
