
package com.elitetaxassociates.backend.service;

import com.elitetaxassociates.backend.entity.Admin;
import com.elitetaxassociates.backend.repository.AdminRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminPasswordService {

    private final AdminRepository adminRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminPasswordService(
            AdminRepository adminRepository,
            PasswordEncoder passwordEncoder) {
        this.adminRepository = adminRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public void changePassword(
            String username,
            String currentPassword,
            String newPassword) {

        Admin admin = adminRepository.findByUsername(username)
                .orElseThrow(() ->
                        new IllegalArgumentException("Administrator account not found"));

        if (!passwordEncoder.matches(currentPassword, admin.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }

        if (passwordEncoder.matches(newPassword, admin.getPassword())) {
            throw new IllegalArgumentException(
                    "New password must be different from the current password");
        }

        admin.setPassword(passwordEncoder.encode(newPassword));

        adminRepository.save(admin);
    }
}
