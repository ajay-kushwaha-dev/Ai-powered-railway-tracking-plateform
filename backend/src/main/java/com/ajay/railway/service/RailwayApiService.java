package com.ajay.railway.service;

import com.ajay.railway.dto.LiveTrainResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import com.ajay.railway.dto.TrainLiveData;
import com.ajay.railway.dto.RouteStop;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;

@Service
public class RailwayApiService {

        @Value("${RAILRADAR_API_KEY}")
        private String apiKey;

        private final HttpClient httpClient = HttpClient.newHttpClient();
        private final ObjectMapper objectMapper = new ObjectMapper();
        private final Map<String, java.util.List<RouteStop>> routeCache = new java.util.concurrent.ConcurrentHashMap<>();

        public LiveTrainResponse getTrainLiveStatus(String trainNumber) {

                String url = "https://api.railradar.in/v1/trains/"
                                + trainNumber + "/live";

                HttpRequest request = HttpRequest.newBuilder()
                                .uri(URI.create(url))
                                .header("Authorization", "Bearer " + apiKey)
                                .header("Accept", "application/json")
                                .GET()
                                .build();

                try {
                        HttpResponse<String> response = httpClient.send(
                                        request,
                                        HttpResponse.BodyHandlers.ofString());

                        return objectMapper.readValue(
                                        response.body(),
                                        LiveTrainResponse.class);

                } catch (Exception e) {
                        throw new RuntimeException(
                                        "Railway API call failed: " + e.getMessage());
                }
        }

        public TrainLiveData getCleanTrainData(String trainNumber) {

                LiveTrainResponse response = getTrainLiveStatus(trainNumber);

                TrainLiveData result = new TrainLiveData();

                if (response.getData() instanceof Map<?, ?> data) {

                        Object trainNumberValue = data.get("trainNumber");
                        Object trainNameValue = data.get("trainName");
                        Object statusValue = data.get("status");
                        Object delayValue = data.get("delayMinutes");

                        result.setTrainNumber(
                                        trainNumberValue != null
                                                        ? trainNumberValue.toString()
                                                        : trainNumber);

                        result.setTrainName(
                                        trainNameValue != null
                                                        ? trainNameValue.toString()
                                                        : "Unknown");

                        result.setStatus(
                                        statusValue != null
                                                        ? statusValue.toString()
                                                        : "Unknown");

                        if (delayValue instanceof Number) {
                                result.setDelayMinutes(
                                                ((Number) delayValue).intValue());
                        }

                        // Current location
                        Object currentLocation = data.get("currentLocation");

                        if (currentLocation instanceof Map<?, ?> current) {

                                Object stationName = current.get("stationName");

                                if (stationName != null) {
                                        result.setCurrentStation(
                                                        stationName.toString());
                                }

                                Object speed = current.get("speedToNextStationKmph");

                                if (speed instanceof Number) {
                                        result.setSpeedKmph(
                                                        ((Number) speed).doubleValue());
                                }
                        }

                        // Next station
                        Object nextHalt = data.get("nextHalt");

                        if (nextHalt instanceof Map<?, ?> next) {

                                Object nextStationName = next.get("stationName");

                                if (nextStationName != null) {
                                        result.setNextStation(
                                                        nextStationName.toString());
                                }
                        }
                }

                return result;
        }

        public java.util.List<RouteStop> getTrainRoute(String trainNumber) {

                // Return cached route if already available
                if (routeCache.containsKey(trainNumber)) {
                        return routeCache.get(trainNumber);
                }

                String url = "https://api.railradar.in/v1/trains/"
                                + trainNumber
                                + "/route?format=geojson&stops=true";

                HttpRequest request = HttpRequest.newBuilder()
                                .uri(URI.create(url))
                                .header("Authorization", "Bearer " + apiKey)
                                .header("Accept", "application/json")
                                .GET()
                                .build();

                try {
                        HttpResponse<String> response = httpClient.send(
                                        request,
                                        HttpResponse.BodyHandlers.ofString());

                        if (response.statusCode() == 429) {
                                throw new RuntimeException(
                                                "RailRadar route API rate limit reached. "
                                                                + "Please try again later.");
                        }

                        if (response.statusCode() != 200) {
                                throw new RuntimeException(
                                                "Route API failed with status: "
                                                                + response.statusCode());
                        }

                        Map<?, ?> root = objectMapper.readValue(
                                        response.body(),
                                        Map.class);

                        Object dataObject = root.get("data");

                        if (!(dataObject instanceof Map<?, ?> data)) {
                                throw new RuntimeException(
                                                "Invalid route API response");
                        }

                        Object stopsObject = data.get("stops");

                        if (!(stopsObject instanceof java.util.List<?> stops)) {
                                throw new RuntimeException(
                                                "No route stops found");
                        }

                        java.util.List<RouteStop> result = new java.util.ArrayList<>();

                        for (Object stopObject : stops) {

                                if (!(stopObject instanceof Map<?, ?> stop)) {
                                        continue;
                                }

                                RouteStop routeStop = new RouteStop();

                                Object sequence = stop.get("sequence");
                                Object code = stop.get("code");
                                Object name = stop.get("name");
                                Object lat = stop.get("lat");
                                Object lng = stop.get("lng");

                                if (sequence instanceof Number) {
                                        routeStop.setSequence(
                                                        ((Number) sequence).intValue());
                                }

                                if (code != null) {
                                        routeStop.setCode(code.toString());
                                }

                                if (name != null) {
                                        routeStop.setName(name.toString());
                                }

                                if (lat instanceof Number) {
                                        routeStop.setLat(
                                                        ((Number) lat).doubleValue());
                                }

                                if (lng instanceof Number) {
                                        routeStop.setLng(
                                                        ((Number) lng).doubleValue());
                                }

                                result.add(routeStop);
                        }

                        // Save route in memory
                        routeCache.put(trainNumber, result);

                        return result;

                } catch (Exception e) {

                        throw new RuntimeException(
                                        "Railway route API call failed: "
                                                        + e.getMessage());
                }
        }

}