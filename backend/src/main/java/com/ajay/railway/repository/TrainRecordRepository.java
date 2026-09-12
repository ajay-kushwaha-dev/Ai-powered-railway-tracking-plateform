package com.ajay.railway.repository;

import com.ajay.railway.entity.TrainRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TrainRecordRepository
                extends JpaRepository<TrainRecord, Long> {

        List<TrainRecord> findAllByOrderByRecordedAtAsc();

        List<TrainRecord> findByTrainNumberOrderByRecordedAtDesc(
                        String trainNumber);

        List<TrainRecord> findTop3ByTrainNumberOrderByRecordedAtDesc(
                        String trainNumber);
}