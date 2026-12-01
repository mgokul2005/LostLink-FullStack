package com.example.lostlink.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.List;
import java.util.Map;

import com.example.lostlink.exception.IntegrationUnavailableException;

@Service
public class GeminiService {

    private final RestClient restClient;
    private final String apiKey;
    private final String model;

    public GeminiService(
            @Value("${gemini.api-key}") String apiKey,
            @Value("${gemini.model}") String model) {

        this.apiKey = apiKey;
        this.model = model;
        this.restClient = RestClient.builder().build();
    }

    public String findPossibleMatches(String lostDescription,
                                      String foundDescription) {

        if (apiKey == null || apiKey.isBlank()) {
            throw new IntegrationUnavailableException(
                    "Gemini is not configured. Set the GEMINI_API_KEY environment variable to enable matching.");
        }

        String prompt =
                "Compare these lost and found item descriptions. " +
                "Reply in exactly this format and nothing else:\n" +
                "SCORE: <number from 0 to 100>\n" +
                "REASON: <two or three short sentences comparing name, category, " +
                "colour, brand, location and date>\n" +
                "Do not claim ownership or certainty.\n\n" +
                "Lost item: " + lostDescription + "\n" +
                "Found item: " + foundDescription;

        Map<String, Object> request = Map.of(
                "contents", new Object[]{
                        Map.of(
                                "parts", new Object[]{
                                        Map.of("text", prompt)
                                }
                        )
                }
        );

        Map<String, Object> response;

        try {
            response = restClient.post()
                    .uri("https://generativelanguage.googleapis.com/v1beta/models/"
                            + model + ":generateContent")
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});
        } catch (RestClientException ex) {
            throw new IntegrationUnavailableException(
                    "The AI service could not be reached right now. Please try again later.");
        }

        Object candidatesValue = response == null ? null : response.get("candidates");
        if (!(candidatesValue instanceof List<?> candidates)
                || candidates.isEmpty()
                || !(candidates.get(0) instanceof Map<?, ?> candidate)
                || !(candidate.get("content") instanceof Map<?, ?> content)
                || !(content.get("parts") instanceof List<?> parts)
                || parts.isEmpty()
                || !(parts.get(0) instanceof Map<?, ?> part)
                || !(part.get("text") instanceof String result)
                || result.isBlank()) {
            throw new IntegrationUnavailableException("The AI service did not return a match assessment.");
        }

        return result;
    }
}