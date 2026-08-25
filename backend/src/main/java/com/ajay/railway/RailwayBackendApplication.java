package com.ajay.railway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableScheduling
@SpringBootApplication
public class RailwayBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(RailwayBackendApplication.class, args);
	}

}
