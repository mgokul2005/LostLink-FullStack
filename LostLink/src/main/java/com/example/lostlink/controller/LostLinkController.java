package com.example.lostlink.controller;

import java.util.List;
import java.util.Map;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.example.lostlink.model.Item;
import com.example.lostlink.security.AuthUser;
import com.example.lostlink.service.LostLinkService;

@RestController
@RequestMapping("/api/items")
public class LostLinkController {

    private final LostLinkService service;

    public LostLinkController(LostLinkService service) {
        this.service = service;
    }

    @PostMapping
    public Item addItem(@RequestBody Item item, @AuthenticationPrincipal AuthUser user) {
        return service.addItem(item, user);
    }

    @GetMapping
    public List<Item> getAllItems() {
        return service.getAllItems();
    }

    @GetMapping("/mine")
    public List<Item> getMyItems(@AuthenticationPrincipal AuthUser user) {
        return service.getMyItems(user);
    }

    @GetMapping("/stats")
    public Map<String, Long> getStats() {
        return service.getStats();
    }

    @GetMapping("/type/{itemType}")
    public List<Item> getItemsByType(@PathVariable String itemType) {
        return service.getItemsByType(itemType);
    }

    @GetMapping("/search")
    public List<Item> searchItems(@RequestParam String keyword) {
        return service.searchItems(keyword);
    }

    @GetMapping("/{id}")
    public Item getItemById(@PathVariable Long id) {
        return service.getItemById(id);
    }

    @PutMapping("/{id}")
    public Item updateItem(
            @PathVariable Long id,
            @RequestBody Item item,
            @AuthenticationPrincipal AuthUser user) {
        return service.updateItem(id, item, user);
    }

    @PutMapping("/{id}/status")
    public Item updateItemStatus(
            @PathVariable Long id,
            @RequestParam String status,
            @AuthenticationPrincipal AuthUser user) {
        return service.updateItemStatus(id, status, user);
    }

    @DeleteMapping("/{id}")
    public Map<String, String> deleteItem(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthUser user) {
        service.deleteItem(id, user);
        return Map.of("message", "Item deleted successfully");
    }
}
