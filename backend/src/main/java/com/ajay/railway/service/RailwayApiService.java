package com.ajay.railway.service;

import com.ajay.railway.dto.LiveTrainResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import com.ajay.railway.dto.TrainLiveData;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;

@Service
public class RailwayApiService {

    @Value("${RAILRADAR_API_KEY}")
    private String apiKey;

    private final HttpClient httpClient = HttpClient.newHttpClient();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public LiveTrainResponse getTrainLiveStatus(String trainNumber) {

        String url = "https://api.railradar.in/v1/trains/"
                + trainNumber + "/live";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("Authorization", "Bearer " + apiKey)
                .header("Accept", "application/json")
                .GET()
                .build();

        try {
            HttpResponse<String> response =
                    httpClient.send(
                            request,
                            HttpResponse.BodyHandlers.ofString()
                    );

            return objectMapper.readValue(
                    response.body(),
                    LiveTrainResponse.class
            );

        } catch (Exception e) {
            throw new RuntimeException(
                    "Railway API call failed: " + e.getMessage()
            );
        }
    }
    
    public TrainLiveData getCleanTrainData(String trainNumber) {

        LiveTrainResponse response =
            getTrainLiveStatus(trainNumber);

        TrainLiveData result = new TrainLiveData();

        if (response.getData() instanceof Map<?, ?> data) {

           Object trainNumberValue = data.get("trainNumber");
           Object trainNameValue = data.get("trainName");
           Object statusValue = data.get("status");
           Object delayValue = data.get("delayMinutes");

           result.setTrainNumber(
                trainNumberValue != null
                        ? trainNumberValue.toString()
                        : trainNumber
           );

           result.setTrainName(
                trainNameValue != null
                        ? trainNameValue.toString()
                        : "Unknown"
           );

           result.setStatus(
                statusValue != null
                        ? statusValue.toString()
                        : "Unknown"
           );

           if (delayValue instanceof Number) {
                result.setDelayMinutes(
                    ((Number) delayValue).intValue()
                );
           }

        // Current location
           Object currentLocation = data.get("currentLocation");

           if (currentLocation instanceof Map<?, ?> current) {

               Object stationName = current.get("stationName");

               if (stationName != null) {
                   result.setCurrentStation(
                        stationName.toString()
                );
           }

            Object speed = current.get("speedToNextStationKmph");

            if (speed instanceof Number) {
                   result.setSpeedKmph(
                        ((Number) speed).doubleValue()
                );
            }
        }

        // Next station
           Object nextHalt = data.get("nextHalt");

           if (nextHalt instanceof Map<?, ?> next) {

               Object nextStationName = next.get("stationName");

               if (nextStationName != null) {
                   result.setNextStation(
                        nextStationName.toString()
                );
               }
           }
    }

    return result;
}
}
    

                      
                        
                   
                                                    
                                                                           
                                                                                                 
                                                          
                                                                                                                           

                                                                                                                        
                                                                                                                                     
                                                                                                                                                                                 
                                                                                                                                                                                                                  
                                                                                                                                                                                                                        
                                                                                                                                                                                                                                          
                                                                                                                                                                                                                                                       
                                                                                                                                                                                                                                                                                          
                                                                                                                                                                                                                                                                                      
                                                                                                                                                                                                                                                                                                      
                                                                                                                                                                                                                                                                                                             
                                                                                                                                                                                                                                                                                                                                    
                                                                                                                                                                                                                                                                                                                                                      
                                                                                                                                                                                                                                                                                                                                                            
                                                                                                                                                                                                                                                                                                                                                              


