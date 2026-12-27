package com.elitetaxassociates.backend.controller;

import com.elitetaxassociates.backend.service.HealthService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {

    private final HealthService healthService;

    public HealthController(HealthService healthService) {
        this.healthService = healthService;
    }

    @GetMapping("/api/health")
    public String checkHealth() {
        return healthService.getHealthStatus();
    }
}