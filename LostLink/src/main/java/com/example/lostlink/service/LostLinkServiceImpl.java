package com.example.lostlink.service;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.lostlink.exception.ForbiddenException;
import com.example.lostlink.exception.ResourceNotFoundException;
import com.example.lostlink.model.Item;
import com.example.lostlink.repository.ClaimRepository;
import com.example.lostlink.repository.ItemRepository;
import com.example.lostlink.security.AuthUser;

@Service
public class LostLinkServiceImpl implements LostLinkService {

    private final ItemRepository repository;
    private final ClaimRepository claimRepository;

    public LostLinkServiceImpl(ItemRepository repository, ClaimRepository claimRepository) {
        this.repository = repository;
        this.claimRepository = claimRepository;
    }

    @Override
    public Item addItem(Item item, AuthUser user) {
        validate(item);

        // never trust these from the client
        item.setId(null);
        item.setReportedBy(user.email());
        item.setStatus("OPEN");
        item.setItemType(item.getItemType().trim().toUpperCase());

        if (item.getDateReported() == null) {
            item.setDateReported(LocalDate.now());
        }

        return repository.save(item);
    }

    @Override
    public List<Item> getAllItems() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    @Override
    public List<Item> getMyItems(AuthUser user) {
        return repository.findByReportedByIgnoreCaseOrderByIdDesc(user.email());
    }

    @Override
    public List<Item> getItemsByType(String itemType) {
        return repository.findByItemTypeIgnoreCase(itemType);
    }

    @Override
    public List<Item> searchItems(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return getAllItems();
        }

        String key = keyword.trim();

        return repository
                .findByItemNameContainingIgnoreCaseOrDescriptionContainingIgnoreCaseOrCategoryContainingIgnoreCaseOrLocationContainingIgnoreCase(
                        key, key, key, key);
    }

    @Override
    public Item getItemById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Item not found"));
    }

    @Override
    public Item updateItem(Long id, Item updatedItem, AuthUser user) {
        Item existingItem = getItemById(id);
        requireOwnerOrAdmin(existingItem, user);
        validate(updatedItem);

        existingItem.setItemName(updatedItem.getItemName());
        existingItem.setDescription(updatedItem.getDescription());
        existingItem.setCategory(updatedItem.getCategory());
        existingItem.setLocation(updatedItem.getLocation());
        existingItem.setDateReported(updatedItem.getDateReported());
        existingItem.setItemType(updatedItem.getItemType().trim().toUpperCase());
        existingItem.setImageUrl(updatedItem.getImageUrl());
        existingItem.setLatitude(updatedItem.getLatitude());
        existingItem.setLongitude(updatedItem.getLongitude());

        return repository.save(existingItem);
    }

    @Override
    public Item updateItemStatus(Long id, String status, AuthUser user) {
        Item item = getItemById(id);
        requireOwnerOrAdmin(item, user);

        String value = status == null ? "" : status.trim().toUpperCase();

        if (!value.equals("OPEN") && !value.equals("RESOLVED")) {
            throw new IllegalArgumentException("Status must be OPEN or RESOLVED.");
        }

        item.setStatus(value);
        return repository.save(item);
    }

    @Override
    @Transactional
    public void deleteItem(Long id, AuthUser user) {
        Item item = getItemById(id);
        requireOwnerOrAdmin(item, user);

        claimRepository.deleteAll(claimRepository.findByItemId(id));
        repository.delete(item);
    }

    @Override
    public Map<String, Long> getStats() {
        Map<String, Long> stats = new LinkedHashMap<>();

        stats.put("total", repository.count());
        stats.put("lost", repository.countByItemTypeIgnoreCase("LOST"));
        stats.put("found", repository.countByItemTypeIgnoreCase("FOUND"));
        stats.put("resolved", repository.countByStatusIgnoreCase("RESOLVED"));

        return stats;
    }

    private void requireOwnerOrAdmin(Item item, AuthUser user) {
        boolean owner = item.getReportedBy() != null
                && item.getReportedBy().equalsIgnoreCase(user.email());

        if (!owner && !user.isAdmin()) {
            throw new ForbiddenException("You can only change your own reports.");
        }
    }

    private void validate(Item item) {
        if (item == null
                || item.getItemName() == null || item.getItemName().isBlank()
                || item.getDescription() == null || item.getDescription().isBlank()) {
            throw new IllegalArgumentException("Item name and description are required.");
        }

        String type = item.getItemType() == null ? "" : item.getItemType().trim();

        if (!type.equalsIgnoreCase("LOST") && !type.equalsIgnoreCase("FOUND")) {
            throw new IllegalArgumentException("Item type must be LOST or FOUND.");
        }

        if (item.getDateReported() != null && item.getDateReported().isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("The date cannot be in the future.");
        }
    }
}
