package com.ajay.railway.service;

import com.ajay.railway.dto.LiveTrainResponse;
import com.ajay.railway.dto.RouteStop;
import com.ajay.railway.dto.TrainLiveData;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RailwayApiService {

        @Value("${RAILRADAR_API_KEY}")
        private String apiKey;

        private final HttpClient httpClient = HttpClient.newHttpClient();
        private final ObjectMapper objectMapper = new ObjectMapper();

        // Route cache
        private final Map<String, List<RouteStop>> routeCache = new ConcurrentHashMap<>();

        // =========================================================
        // LIVE TRAIN STATUS
        // =========================================================

        public LiveTrainResponse getTrainLiveStatus(String trainNumber) {

               // String url = "https://api.railradar.in/v1/trains/"
                               // + trainNumber
                             //   + "/live";
                String url = "https://api.railradar.in/v1/trains/"
                                + trainNumber
                                + "/live?includeCoordinates=true";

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
                                                "RailRadar API rate limit reached. Please try again later.");
                        }

                        if (response.statusCode() != 200) {
                                throw new RuntimeException(
                                                "Railway API failed with status: "
                                                                + response.statusCode());
                        }

                        LiveTrainResponse liveResponse = objectMapper.readValue(
                                        response.body(),
                                        LiveTrainResponse.class);

                        /*
                         * IMPORTANT:
                         * Live API response already contains the complete route.
                         * We store that route in memory so /route endpoint does NOT
                         * make another RailRadar API request.
                         */
                        cacheRouteFromLiveResponse(trainNumber, liveResponse);

                        return liveResponse;

                } catch (Exception e) {

                        throw new RuntimeException(
                                        "Railway API call failed: "
                                                        + e.getMessage());
                }
        }

        // =========================================================
        // CLEAN TRAIN DATA
        // =========================================================

        public TrainLiveData getCleanTrainData(String trainNumber) {

                /*
                 * This makes ONE RailRadar API call.
                 *
                 * The same response is also used to build the route.
                 */
                LiveTrainResponse response = getTrainLiveStatus(trainNumber);

                TrainLiveData result = new TrainLiveData();

                if (response.getData() instanceof Map<?, ?> data) {

                        // -------------------------
                        // BASIC TRAIN INFORMATION
                        // -------------------------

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

                        // -------------------------
                        // CURRENT LOCATION
                        // -------------------------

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

                        // -------------------------
                        // NEXT STATION
                        // -------------------------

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
        // =========================================================
        // BUILD ROUTE FROM LIVE RESPONSE
        // =========================================================

        private void cacheRouteFromLiveResponse(
                        String trainNumber,
                        LiveTrainResponse response) {

                if (!(response.getData() instanceof Map<?, ?> data)) {
                        return;
                }

                Object routeObject = data.get("route");

                if (!(routeObject instanceof List<?> routeList)) {
                        return;
                }

                List<RouteStop> result = new ArrayList<>();

                for (Object routeObjectItem : routeList) {

                        if (!(routeObjectItem instanceof Map<?, ?> stop)) {
                                continue;
                        }

                        RouteStop routeStop = new RouteStop();

                        // -------------------------
                        // SEQUENCE
                        // -------------------------

                        Object sequence = stop.get("sequence");

                        if (sequence instanceof Number) {

                                routeStop.setSequence(
                                                ((Number) sequence).intValue());
                        }

                        // -------------------------
                        // STATION CODE
                        // -------------------------

                        Object stationCode = stop.get("stationCode");

                        if (stationCode != null) {

                                routeStop.setCode(
                                                stationCode.toString());
                        }

                        // -------------------------
                        // STATION NAME
                        // -------------------------

                        Object stationName = stop.get("stationName");

                        if (stationName != null) {

                                routeStop.setName(
                                                stationName.toString());
                        }

                        // -------------------------
                        // LATITUDE
                        // -------------------------

                        Object lat = stop.get("lat");

                        if (lat instanceof Number) {

                                routeStop.setLat(
                                                ((Number) lat).doubleValue());
                        }

                        // -------------------------
                        // LONGITUDE
                        // -------------------------

                        Object lng = stop.get("lng");

                        if (lng instanceof Number) {

                                routeStop.setLng(
                                                ((Number) lng).doubleValue());
                        }

                        // -------------------------
                        // SCHEDULED ARRIVAL
                        // -------------------------

                        Object scheduledArrival = stop.get("scheduledArrival");

                        if (scheduledArrival != null) {

                                routeStop.setScheduledArrival(
                                                scheduledArrival.toString());
                        }

                        // -------------------------
                        // SCHEDULED DEPARTURE
                        // -------------------------

                        Object scheduledDeparture = stop.get("scheduledDeparture");

                        if (scheduledDeparture != null) {

                                routeStop.setScheduledDeparture(
                                                scheduledDeparture.toString());
                        }

                        // -------------------------
                        // ACTUAL ARRIVAL
                        // -------------------------

                        Object actualArrival = stop.get("actualArrival");

                        if (actualArrival != null) {

                                routeStop.setActualArrival(
                                                actualArrival.toString());
                        }

                        // -------------------------
                        // ACTUAL DEPARTURE
                        // -------------------------

                        Object actualDeparture = stop.get("actualDeparture");

                        if (actualDeparture != null) {

                                routeStop.setActualDeparture(
                                                actualDeparture.toString());
                        }

                        // -------------------------
                        // ARRIVAL DELAY
                        // -------------------------

                        Object delayArrival = stop.get("delayArrival");

                        if (delayArrival instanceof Number) {

                                routeStop.setDelayArrival(
                                                ((Number) delayArrival).intValue());
                        }

                        // -------------------------
                        // DEPARTURE DELAY
                        // -------------------------

                        Object delayDeparture = stop.get("delayDeparture");

                        if (delayDeparture instanceof Number) {

                                routeStop.setDelayDeparture(
                                                ((Number) delayDeparture).intValue());
                        }

                        // -------------------------
                        // PLATFORM
                        // -------------------------

                        Object platform = stop.get("platform");

                        if (platform != null) {

                                routeStop.setPlatform(
                                                platform.toString());
                        }

                        // -------------------------
                        // DISTANCE
                        // -------------------------

                        Object distance = stop.get("distance");

                        if (distance instanceof Number) {

                                routeStop.setDistance(
                                                ((Number) distance).doubleValue());
                        }

                        // -------------------------
                        // STATUS
                        // -------------------------

                        Object status = stop.get("status");

                        if (status != null) {

                                routeStop.setStatus(
                                                status.toString());
                        }

                        // -------------------------
                        // HALT
                        // -------------------------

                        Object halt = stop.get("isHalt");

                        if (halt instanceof Boolean) {

                                routeStop.setHalt(
                                                (Boolean) halt);
                        }

                        result.add(routeStop);
                }

                // Sort by sequence
                result.sort(
                                (a, b) -> Integer.compare(
                                                a.getSequence(),
                                                b.getSequence()));

                // Store in cache
                routeCache.put(
                                trainNumber,
                                result);
        }

        // =========================================================
        // GET TRAIN ROUTE
        // =========================================================

        public List<RouteStop> getTrainRoute(
                        String trainNumber) {

                /*
                 * Normally this route is already cached because
                 * getCleanTrainData() called getTrainLiveStatus()
                 * first.
                 */
                if (routeCache.containsKey(trainNumber)) {

                        return routeCache.get(trainNumber);
                }

                /*
                 * If route is not cached, make ONE live API call.
                 *
                 * No separate /route API call is made.
                 */
                getTrainLiveStatus(trainNumber);

                List<RouteStop> route = routeCache.get(trainNumber);

                if (route == null || route.isEmpty()) {

                        throw new RuntimeException(
                                        "No route stops found for train "
                                                        + trainNumber);
                }

                return route;
        }
}