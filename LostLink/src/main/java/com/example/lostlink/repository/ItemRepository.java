package com.example.lostlink.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.lostlink.model.Item;

public interface ItemRepository extends JpaRepository<Item, Long> {

    List<Item> findByItemTypeIgnoreCase(String itemType);

    List<Item> findByCategoryContainingIgnoreCase(String category);

    List<Item> findByItemNameContainingIgnoreCase(String itemName);

    List<Item> findByLocationContainingIgnoreCase(String location);

    List<Item> findByItemNameContainingIgnoreCaseOrDescriptionContainingIgnoreCaseOrCategoryContainingIgnoreCaseOrLocationContainingIgnoreCase(
            String name, String description, String category, String location);

    List<Item> findByReportedByIgnoreCaseOrderByIdDesc(String reportedBy);

    long countByItemTypeIgnoreCase(String itemType);

    long countByStatusIgnoreCase(String status);
}
