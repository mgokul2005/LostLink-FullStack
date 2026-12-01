package com.example.lostlink.service;

import java.util.List;
import java.util.Map;

import com.example.lostlink.model.Item;
import com.example.lostlink.security.AuthUser;

public interface LostLinkService {

    Item addItem(Item item, AuthUser user);

    List<Item> getAllItems();

    List<Item> getMyItems(AuthUser user);

    List<Item> getItemsByType(String itemType);

    List<Item> searchItems(String keyword);

    Item getItemById(Long id);

    Item updateItem(Long id, Item item, AuthUser user);

    Item updateItemStatus(Long id, String status, AuthUser user);

    void deleteItem(Long id, AuthUser user);

    Map<String, Long> getStats();
}
