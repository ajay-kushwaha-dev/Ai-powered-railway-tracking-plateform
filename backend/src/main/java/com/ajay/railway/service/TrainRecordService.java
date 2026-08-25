package com.ajay.railway.service;

import com.ajay.railway.dto.TrainLiveData;
import com.ajay.railway.entity.TrainRecord;
import com.ajay.railway.repository.TrainRecordRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class TrainRecordService {

    private final TrainRecordRepository repository;

        public TrainRecordService(TrainRecordRepository repository) {
                this.repository = repository;
                    }

                        public TrainRecord saveTrainData(TrainLiveData data) {

                                TrainRecord record = new TrainRecord();

                                        record.setTrainNumber(data.getTrainNumber());
                                                record.setTrainName(data.getTrainName());
                                                        record.setStatus(data.getStatus());
                                                                record.setCurrentStation(data.getCurrentStation());
                                                                        record.setNextStation(data.getNextStation());
                                                                                record.setDelayMinutes(data.getDelayMinutes());
                                                                                        record.setSpeedKmph(data.getSpeedKmph());
                                                                                                record.setRecordedAt(LocalDateTime.now());

                                                                                                        return repository.save(record);
                                                                                                            }
                                                                                                            public java.util.List<TrainRecord> getTrainHistory(
                                                                                                                        String trainNumber) {

                                                                                                                            return repository
                                                                                                                                        .findByTrainNumberOrderByRecordedAtDesc(trainNumber);
                                                                                                                                        }
                                                                                                                                        public java.util.List<TrainRecord> getAllTrainData() {

                                                                                                                                                return repository.findAllByOrderByRecordedAtAsc();
                                                                                                                                                    
                                                                                                                                        }
                                                                                                            
                                                                                                            }