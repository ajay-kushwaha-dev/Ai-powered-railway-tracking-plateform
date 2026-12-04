package com.ajay.railway.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

@RestController
@RequestMapping("/api/stations")
@CrossOrigin(origins = "*")
public class StationSearchController {

    @Value("${RAILRADAR_API_KEY}")
    private String apiKey;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newHttpClient();

    @GetMapping(value = "/search", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> searchStations(@RequestParam String q) {
        try {
            if (q == null || q.trim().length() < 2) {
                return ResponseEntity.badRequest().body("[]");
            }

            String query = java.net.URLEncoder.encode(
                    q.trim(),
                    java.nio.charset.StandardCharsets.UTF_8);

            String url = "https://api.railradar.in/v1/lookup/search/stations?q=" + query + "&limit=10";

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Authorization", "Bearer " + apiKey)
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                return ResponseEntity.status(response.statusCode()).body("[]");
            }

            JsonNode root = objectMapper.readTree(response.body());
            JsonNode data = root.path("data");

            if (!data.isArray()) {
                return ResponseEntity.ok("[]");
            }

            return ResponseEntity.ok(data.toString());

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("[]");
        }
    }

    @GetMapping(value = "/trains", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> getTrainsBetweenStations(
            @RequestParam String from,
            @RequestParam String to) {

        try {
            if (from == null || from.trim().isEmpty() || to == null || to.trim().isEmpty()) {
                return ResponseEntity.badRequest().body("{}");
            }

            String fromCode = from.trim().toUpperCase();
            String toCode = to.trim().toUpperCase();

            String url = "https://api.railradar.in/v1/trains/between/" + fromCode + "/" + toCode;

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Authorization", "Bearer " + apiKey)
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                return ResponseEntity.status(response.statusCode()).body("{}");
            }

            JsonNode root = objectMapper.readTree(response.body());
            JsonNode data = root.path("data");

            if (!data.isObject()) {
                return ResponseEntity.ok("{}");
            }

            return ResponseEntity.ok(data.toString());

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("{}");
        }
    }
}