package com.elitetaxassociates.backend.service;

import org.springframework.stereotype.Service;

@Service
public class HealthService {

    public String getHealthStatus() {
        return "Elite Tax Associates Backend is running successfully!";
    }
}