
package com.elitetaxassociates.backend.service;

import com.elitetaxassociates.backend.entity.Admin;
import com.elitetaxassociates.backend.repository.AdminRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminAccountService {

    private final AdminRepository adminRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminAccountService(
            AdminRepository adminRepository,
            PasswordEncoder passwordEncoder) {

        this.adminRepository = adminRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public Admin createAdmin(String username, String rawPassword) {

        if (username == null || username.isBlank()) {
            throw new IllegalArgumentException("Username is required.");
        }

        if (rawPassword == null || rawPassword.length() < 12) {
            throw new IllegalArgumentException(
                    "Password must contain at least 12 characters."
            );
        }

        String cleanUsername = username.trim();

        if (adminRepository.existsByUsername(cleanUsername)) {
            throw new IllegalArgumentException(
                    "An administrator with this username already exists."
            );
        }

        Admin admin = new Admin();

        admin.setUsername(cleanUsername);
        admin.setPassword(passwordEncoder.encode(rawPassword));

        return adminRepository.save(admin);
    }

    public boolean adminExists(String username) {
        return adminRepository.existsByUsername(username);
    }

    @Transactional
    public void changePassword(
            String username,
            String currentPassword,
            String newPassword,
            String confirmPassword) {

        Admin admin = adminRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Administrator account not found."
                ));

        if (currentPassword == null ||
                !passwordEncoder.matches(currentPassword, admin.getPassword())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Your current password is incorrect."
            );
        }

        if (newPassword == null || newPassword.length() < 12) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "New password must contain at least 12 characters."
            );
        }

        if (!newPassword.equals(confirmPassword)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "New password and confirmation do not match."
            );
        }

        if (passwordEncoder.matches(newPassword, admin.getPassword())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Your new password must be different from your current password."
            );
        }

        admin.setPassword(passwordEncoder.encode(newPassword));

        adminRepository.save(admin);
    }
}
