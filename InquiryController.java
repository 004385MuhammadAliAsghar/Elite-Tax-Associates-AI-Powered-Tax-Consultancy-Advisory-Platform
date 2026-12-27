
package com.elitetaxassociates.backend.controller;

import com.elitetaxassociates.backend.dto.InquiryNoteRequest;
import com.elitetaxassociates.backend.dto.InquiryNoteResponse;
import com.elitetaxassociates.backend.dto.InquiryActivityResponse;
import com.elitetaxassociates.backend.dto.InquiryRequest;
import com.elitetaxassociates.backend.entity.Inquiry;
import com.elitetaxassociates.backend.entity.InquiryStatus;
import com.elitetaxassociates.backend.service.InquiryService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inquiries")
public class InquiryController {

    private final InquiryService inquiryService;

    public InquiryController(InquiryService inquiryService) {
        this.inquiryService = inquiryService;
    }

    // Public inquiry submission
    @PostMapping
    public ResponseEntity<?> createInquiry(
            @Valid @RequestBody InquiryRequest request) {

        Inquiry savedInquiry = inquiryService.createInquiry(request);

        Map<String, Object> response = Map.of(
                "success", true,
                "message", "Your inquiry has been submitted successfully!",
                "inquiryId", savedInquiry.getId()
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Retrieve active inquiries
    @GetMapping
    public ResponseEntity<List<Inquiry>> getAllInquiries() {

        return ResponseEntity.ok(
                inquiryService.getAllInquiries()
        );
    }

    // Retrieve archived inquiries
    @GetMapping("/archived")
    public ResponseEntity<List<Inquiry>> getArchivedInquiries() {

        return ResponseEntity.ok(
                inquiryService.getArchivedInquiries()
        );
    }

    // Dashboard statistics
    @GetMapping("/stats")
    public ResponseEntity<Map<String, Long>> getDashboardStats() {

        return ResponseEntity.ok(
                inquiryService.getDashboardStats()
        );
    }

    // Update inquiry status
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateInquiryStatus(
            @PathVariable Long id,
            @RequestParam InquiryStatus status,
            Authentication authentication) {

        Inquiry updatedInquiry =
                inquiryService.updateInquiryStatus(
                        id,
                        status,
                        authentication.getName()
                );

        Map<String, Object> response = Map.of(
                "success", true,
                "message", "Inquiry status updated successfully!",
                "inquiryId", updatedInquiry.getId(),
                "status", updatedInquiry.getStatus().name()
        );

        return ResponseEntity.ok(response);
    }

    // Add a private internal note
    @PostMapping("/{id}/notes")
    public ResponseEntity<InquiryNoteResponse> addNote(
            @PathVariable Long id,
            @Valid @RequestBody InquiryNoteRequest request,
            Authentication authentication) {

        InquiryNoteResponse note =
                inquiryService.addNote(
                        id,
                        request.note(),
                        authentication.getName()
                );

        return ResponseEntity.status(HttpStatus.CREATED).body(note);
    }

    // Retrieve private notes
    @GetMapping("/{id}/notes")
    public ResponseEntity<List<InquiryNoteResponse>> getNotes(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                inquiryService.getNotes(id)
        );
    }

    // Retrieve activity history
    @GetMapping("/{id}/activities")
    public ResponseEntity<List<InquiryActivityResponse>> getActivities(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                inquiryService.getActivities(id)
        );
    }

    // Archive inquiry
    @PutMapping("/{id}/archive")
    public ResponseEntity<?> archiveInquiry(
            @PathVariable Long id,
            Authentication authentication) {

        Inquiry inquiry = inquiryService.archiveInquiry(
                id,
                authentication.getName()
        );

        return ResponseEntity.ok(
                Map.of(
                        "success", true,
                        "message", "Inquiry archived successfully!",
                        "inquiryId", inquiry.getId(),
                        "archived", inquiry.isArchived()
                )
        );
    }

    // Restore inquiry
    @PutMapping("/{id}/restore")
    public ResponseEntity<?> restoreInquiry(
            @PathVariable Long id,
            Authentication authentication) {

        Inquiry inquiry = inquiryService.restoreInquiry(
                id,
                authentication.getName()
        );

        return ResponseEntity.ok(
                Map.of(
                        "success", true,
                        "message", "Inquiry restored successfully!",
                        "inquiryId", inquiry.getId(),
                        "archived", inquiry.isArchived()
                )
        );
    }
}
