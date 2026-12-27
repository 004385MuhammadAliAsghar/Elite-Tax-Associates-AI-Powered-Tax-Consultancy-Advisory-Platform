
package com.elitetaxassociates.backend.controller;

import com.elitetaxassociates.backend.dto.ChangePasswordRequest;
import com.elitetaxassociates.backend.service.AdminPasswordService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AdminPasswordController {

    private final AdminPasswordService adminPasswordService;

    public AdminPasswordController(AdminPasswordService adminPasswordService) {
        this.adminPasswordService = adminPasswordService;
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            Authentication authentication) {

        adminPasswordService.changePassword(
                authentication.getName(),
                request.getCurrentPassword(),
                request.getNewPassword()
        );

        return ResponseEntity.ok(Map.of(
                "success", "true",
                "message", "Password updated successfully"
        ));
    }
}
