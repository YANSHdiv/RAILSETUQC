package com.railsetu;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class RailSetuApplication {
    public static void main(String[] args) {
        SpringApplication.run(RailSetuApplication.class, args);
    }
}
