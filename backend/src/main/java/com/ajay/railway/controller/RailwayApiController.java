package com.ajay.railway.controller;

import com.ajay.railway.dto.LiveTrainResponse;
import com.ajay.railway.service.RailwayApiService;
import org.springframework.web.bind.annotation.*;
import com.ajay.railway.dto.TrainLiveData;
import com.ajay.railway.entity.TrainRecord;
import com.ajay.railway.service.TrainRecordService;

@RestController
@RequestMapping("/api/railway")
public class RailwayApiController {
    private final TrainRecordService trainRecordService;

    private final RailwayApiService railwayApiService;
    public RailwayApiController(
                RailwayApiService railwayApiService,
                        TrainRecordService trainRecordService) {

                            this.railwayApiService = railwayApiService;
                                this.trainRecordService = trainRecordService;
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

                TrainLiveData data =
                            railwayApiService.getCleanTrainData(trainNumber);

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
}