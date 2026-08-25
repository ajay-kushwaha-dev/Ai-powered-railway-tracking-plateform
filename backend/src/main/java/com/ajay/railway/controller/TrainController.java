package com.ajay.railway.controller;

import com.ajay.railway.entity.Train;
import com.ajay.railway.service.TrainService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/trains")
public class TrainController {

    private final TrainService trainService;

        public TrainController(TrainService trainService) {
                this.trainService = trainService;
                    }

                        @GetMapping
                            public List<Train> getAllTrains() {
                                    return trainService.getAllTrains();
                                        }

                                            @GetMapping("/{id}")
                                                public Train getTrainById(@PathVariable Long id) {
                                                        return trainService.getTrainById(id);
                                                            }

                                                                @PostMapping
                                                                    public Train createTrain(@RequestBody Train train) {
                                                                            return trainService.saveTrain(train);
                                                                                }

                                                                                    @DeleteMapping("/{id}")
                                                                                        public String deleteTrain(@PathVariable Long id) {
                                                                                                trainService.deleteTrain(id);
                                                                                                        return "Train deleted successfully";
                                                                                                            }
}