package com.ajay.railway.service;

import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.List;

@Service
public class AiPredictionService {

        public double predictDelay(
                        String trainNumber,
                        double delayMinutes,
                        double delayLag1,
                        double delayLag2,
                        double delayLag3,
                        double delayChange,
                        double delayAcceleration,
                        double rollingDelay,
                        double rollingStd,
                        int hour,
                        int minute) throws Exception {

                ProcessBuilder processBuilder = new ProcessBuilder(
                                "python3",
                                "../ai-model/predict.py",
                                trainNumber,
                                String.valueOf(delayMinutes),
                                String.valueOf(delayLag1),
                                String.valueOf(delayLag2),
                                String.valueOf(delayLag3),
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
                        throw new RuntimeException("AI prediction failed:\n" + fullLog);
                }

                String lastLine = outputLines.get(outputLines.size() - 1).trim();
                return Double.parseDouble(lastLine);
        }
}
