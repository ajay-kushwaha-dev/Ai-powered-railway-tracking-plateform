package com.ajay.railway.controller;

import com.ajay.railway.dto.LiveTrainResponse;
import com.ajay.railway.service.RailwayApiService;
import org.springframework.web.bind.annotation.*;
import com.ajay.railway.dto.TrainLiveData;
import com.ajay.railway.entity.TrainRecord;
import com.ajay.railway.service.TrainRecordService;
import com.ajay.railway.service.AiPredictionService;
import java.util.Map;
import java.util.HashMap;

@RestController
@RequestMapping("/api/railway")
@CrossOrigin(origins = "*")
public class RailwayApiController {
    private final TrainRecordService trainRecordService;

    private final RailwayApiService railwayApiService;

    private final AiPredictionService aiPredictionService;

    public RailwayApiController(
            RailwayApiService railwayApiService,
            TrainRecordService trainRecordService,
            AiPredictionService aiPredictionService) {

        this.railwayApiService = railwayApiService;
        this.trainRecordService = trainRecordService;
        this.aiPredictionService = aiPredictionService;
    }

    @GetMapping("/train/{trainNumber}/live")
    public LiveTrainResponse getLiveTrainStatus(
            @PathVariable String trainNumber) {

        return railwayApiService.getTrainLiveStatus(trainNumber);
    }

    @GetMapping("/train/{trainNumber}/clean")
    public TrainLiveData getCleanTrainData(
            @PathVariable String trainNumber) {

        return railwayApiService.getCleanTrainData(trainNumber);
    }

    @PostMapping("/train/{trainNumber}/save")
    public TrainRecord saveTrainData(
            @PathVariable String trainNumber) {

        TrainLiveData data = railwayApiService.getCleanTrainData(trainNumber);

        return trainRecordService.saveTrainData(data);
    }

    @GetMapping("/train/{trainNumber}/history")
    public java.util.List<TrainRecord> getTrainHistory(
            @PathVariable String trainNumber) {

        return trainRecordService.getTrainHistory(trainNumber);
    }

    @GetMapping("/dataset")
    public java.util.List<TrainRecord> getDataset() {

        return trainRecordService.getAllTrainData();
    }

    @GetMapping("/train/{trainNumber}/prediction")
    public Map<String, Object> getPrediction(
            @PathVariable String trainNumber) {

        try {
            TrainLiveData data = railwayApiService.getCleanTrainData(trainNumber);

            if (data == null) {
                Map<String, Object> error = new HashMap<>();
                error.put(
                        "error",
                        "No data found for train: " + trainNumber);
                return error;
            }

            double currentDelay = data.getDelayMinutes();

            // AI features are now calculated automatically
            // from train history inside AiPredictionService
            double prediction = aiPredictionService.predictDelay(trainNumber);

            Map<String, Object> result = new HashMap<>();

            result.put("trainNumber", trainNumber);
            result.put("currentDelay", currentDelay);
            result.put("predictedDelay15Min", prediction);

            return result;

        } catch (Exception e) {

            e.printStackTrace();

            Map<String, Object> error = new HashMap<>();

            error.put("error", e.getMessage());
            error.put(
                    "exceptionType",
                    e.getClass().getName());

            return error;
        }
    }

    @GetMapping("/train/{trainNumber}/route")
    public org.springframework.http.ResponseEntity<?> getTrainRoute(
            @PathVariable String trainNumber) {
        try {
            return org.springframework.http.ResponseEntity.ok(
                    railwayApiService.getTrainRoute(trainNumber));
        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().contains("rate limit")) {
                return org.springframework.http.ResponseEntity
                        .status(429)
                        .body(Map.of(
                                "status", 429,
                                "error", "Too Many Requests",
                                "message", "RailRadar rate limit reached. Please try after some time."));
            }
            return org.springframework.http.ResponseEntity
                    .status(500)
                    .body(Map.of("error", e.getMessage()));
        }
    }

}