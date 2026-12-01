package com.example.lostlink.controller;

import com.example.lostlink.service.GeminiService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/matches")
public class MatchController {

    private final GeminiService geminiService;

    public MatchController(GeminiService geminiService) {
        this.geminiService = geminiService;
    }

    @PostMapping("/suggest")
    public ResponseEntity<?> suggestMatches(
            @RequestBody Map<String, String> request) {

        String lost = request.get("lostDescription");
        String found = request.get("foundDescription");

        if (lost == null || found == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Both descriptions are required."));
        }

        String result = geminiService.findPossibleMatches(lost, found);

        return ResponseEntity.ok(Map.of("result", result));
    }
}