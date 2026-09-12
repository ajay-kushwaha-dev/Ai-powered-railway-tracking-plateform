package com.ajay.railway.service;

import com.ajay.railway.entity.TrainRecord;
import com.ajay.railway.repository.TrainRecordRepository;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class AiPredictionService {

        private final TrainRecordRepository repository;

        public AiPredictionService(TrainRecordRepository repository) {
                this.repository = repository;
        }

        public double predictDelay(String trainNumber) throws Exception {

                List<TrainRecord> history = repository.findTop3ByTrainNumberOrderByRecordedAtDesc(trainNumber);

                if (history.isEmpty()) {
                        throw new RuntimeException(
                                        "No historical data found for train " + trainNumber);
                }

                // Latest record
                TrainRecord latest = history.get(0);

                double currentDelay = latest.getDelayMinutes();

                // Previous delays
                double lag1 = history.size() > 1
                                ? history.get(1).getDelayMinutes()
                                : currentDelay;

                double lag2 = history.size() > 2
                                ? history.get(2).getDelayMinutes()
                                : lag1;

                double lag3 = lag2;

                // Delay change
                double delayChange = currentDelay - lag1;

                // Delay acceleration
                double previousChange = lag1 - lag2;
                double delayAcceleration = delayChange - previousChange;

                // Rolling delay
                double rollingDelay = (currentDelay + lag1 + lag2) / 3.0;

                // Rolling standard deviation
                double mean = rollingDelay;

                double variance = ((currentDelay - mean) * (currentDelay - mean)
                                + (lag1 - mean) * (lag1 - mean)
                                + (lag2 - mean) * (lag2 - mean))
                                / 3.0;

                double rollingStd = Math.sqrt(variance);

                LocalDateTime recordedAt = latest.getRecordedAt();

                int hour = recordedAt.getHour();
                int minute = recordedAt.getMinute();

                ProcessBuilder processBuilder = new ProcessBuilder(
                                "python3",
                                "../ai-model/predict.py",
                                trainNumber,
                                String.valueOf(currentDelay),
                                String.valueOf(lag1),
                                String.valueOf(lag2),
                                String.valueOf(lag3),
                                String.valueOf(delayChange),
                                String.valueOf(delayAcceleration),
                                String.valueOf(rollingDelay),
                                String.valueOf(rollingStd),
                                String.valueOf(hour),
                                String.valueOf(minute));

                processBuilder.redirectErrorStream(true);

                Process process = processBuilder.start();

                BufferedReader reader = new BufferedReader(
                                new InputStreamReader(process.getInputStream()));

                List<String> outputLines = new ArrayList<>();
                String line;

                while ((line = reader.readLine()) != null) {
                        outputLines.add(line);
                }

                int exitCode = process.waitFor();

                if (exitCode != 0 || outputLines.isEmpty()) {
                        String fullLog = String.join("\n", outputLines);
                        throw new RuntimeException(
                                        "AI prediction failed:\n" + fullLog);
                }

                String lastLine = outputLines.get(outputLines.size() - 1).trim();

                return Double.parseDouble(lastLine);
        }
}