
package com.elitetaxassociates.backend.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

   private final AuthenticationManager authenticationManager;
private final SecurityContextRepository securityContextRepository;

public AuthController(
        AuthenticationManager authenticationManager,
        SecurityContextRepository securityContextRepository) {

    this.authenticationManager = authenticationManager;
    this.securityContextRepository = securityContextRepository;
}

    
@PostMapping("/login")
public ResponseEntity<?> login(
        @RequestBody LoginRequest request,
        HttpServletRequest httpRequest,
        HttpServletResponse httpResponse) {

    try {

        Authentication authentication =
                authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(
                                request.username(),
                                request.password()
                        )
                );

        SecurityContext context =
                SecurityContextHolder.createEmptyContext();

        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);

        securityContextRepository.saveContext(
                context,
                httpRequest,
                httpResponse
        );

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Login successful",
                "username", authentication.getName()
        ));

    } catch (BadCredentialsException exception) {

        SecurityContextHolder.clearContext();

        return ResponseEntity.status(401).body(Map.of(
                "success", false,
                "message", "Invalid username or password."
        ));
    }
}


    @GetMapping("/me")
    public ResponseEntity<?> currentAdmin() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        return ResponseEntity.ok(Map.of(
                "authenticated", true,
                "username", authentication.getName()
        ));
    }

    public record LoginRequest(
            String username,
            String password
    ) {
    }
}
