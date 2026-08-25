package com.ajay.railway.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "train_records")
public class TrainRecord {

    @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
            private Long id;

            private String trainNumber;
            private String trainName;
            private String status;
            private String currentStation;
            private String nextStation;
            private int delayMinutes;
            private double speedKmph;
                                            private LocalDateTime recordedAt;

                                                public Long getId() {
                                                        return id;
                                                            }

                                                                public String getTrainNumber() {
                                                                        return trainNumber;
                                                                            }

                                                                                public void setTrainNumber(String trainNumber) {
                                                                                        this.trainNumber = trainNumber;
                                                                                            }

                                                                                                public String getTrainName() {
                                                                                                        return trainName;
                                                                                                            }

                                                                                                                public void setTrainName(String trainName) {
                                                                                                                        this.trainName = trainName;
                                                                                                                            }

                                                                                                                                public String getStatus() {
                                                                                                                                        return status;
                                                                                                                                            }

                                                                                                                                                public void setStatus(String status) {
                                                                                                                                                        this.status = status;
                                                                                                                                                            }

                                                                                                                                                                public String getCurrentStation() {
                                                                                                                                                                        return currentStation;
                                                                                                                                                                            }

                                                                                                                                                                                public void setCurrentStation(String currentStation) {
                                                                                                                                                                                        this.currentStation = currentStation;
                                                                                                                                                                                            }

                                                                                                                                                                                                public String getNextStation() {
                                                                                                                                                                                                        return nextStation;
                                                                                                                                                                                                            }

                                                                                                                                                                                                                public void setNextStation(String nextStation) {
                                                                                                                                                                                                                        this.nextStation = nextStation;
                                                                                                                                                                                                                            }

                                                                                                                                                                                                                                public int getDelayMinutes() {
                                                                                                                                                                                                                                        return delayMinutes;
                                                                                                                                                                                                                                            }

                                                                                                                                                                                                                                                public void setDelayMinutes(int delayMinutes) {
                                                                                                                                                                                                                                                        this.delayMinutes = delayMinutes;
                                                                                                                                                                                                                                                            }

                                                                                                                                                                                                                                                                public double getSpeedKmph() {
                                                                                                                                                                                                                                                                        return speedKmph;
                                                                                                                                                                                                                                                                            }

                                                                                                                                                                                                                                                                                public void setSpeedKmph(double speedKmph) {
                                                                                                                                                                                                                                                                                        this.speedKmph = speedKmph;
                                                                                                                                                                                                                                                                                            }

                                                                                                                                                                                                                                                                                                public LocalDateTime getRecordedAt() {
                                                                                                                                                                                                                                                                                                        return recordedAt;
                                                                                                                                                                                                                                                                                                            }

                                                                                                                                                                                                                                                                                                                public void setRecordedAt(LocalDateTime recordedAt) {
                                                                                                                                                                                                                                                                                                                        this.recordedAt = recordedAt;
                                                                                                                                                                                                                                                                                                                            }
                                                                                                                                                                                                                                                                                                                            }