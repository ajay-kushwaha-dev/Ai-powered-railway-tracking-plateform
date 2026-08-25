package com.ajay.railway.service;

import com.ajay.railway.entity.Train;
import com.ajay.railway.repository.TrainRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TrainService {

    private final TrainRepository trainRepository;

        public TrainService(TrainRepository trainRepository) {
                this.trainRepository = trainRepository;
                    }

                        public List<Train> getAllTrains() {
                                return trainRepository.findAll();
                                    }

                                        public Train getTrainById(Long id) {
                                                return trainRepository.findById(id)
                                                                .orElse(null);
                                                                    }

                                                                        public Train saveTrain(Train train) {
                                                                                return trainRepository.save(train);
                                                                                    }

                                                                                        public void deleteTrain(Long id) {
                                                                                                trainRepository.deleteById(id);
                                                                                                    }
                                                                                                    }