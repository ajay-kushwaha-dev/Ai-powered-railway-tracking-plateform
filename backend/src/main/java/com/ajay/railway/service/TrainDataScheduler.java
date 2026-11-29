package com.ajay.railway.service;

import org.springframework.beans.factory.annotation.Value;
//import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class TrainDataScheduler {

    private final RailwayApiService railwayApiService;
    private final TrainRecordService trainRecordService;

    @Value("${railway.trains}")
    private String trainNumbers;

    public TrainDataScheduler(
            RailwayApiService railwayApiService,
            TrainRecordService trainRecordService) {

        this.railwayApiService = railwayApiService;
        this.trainRecordService = trainRecordService;
    }

//    @Scheduled(fixedRate = 300000)
    public void collectTrainData() {

        String[] trains = trainNumbers.split(",");

        for (String trainNumber : trains) {

            trainNumber = trainNumber.trim();

            try {

                var trainData =
                        railwayApiService
                                .getCleanTrainData(trainNumber);

                trainRecordService.saveTrainData(trainData);

                System.out.println(
                        "Train data saved: " + trainNumber
                );

            } catch (Exception e) {

                System.out.println(
                        "Failed for train "
                                + trainNumber
                                + ": "
                                + e.getMessage()
                );
            }
        }
    }
}