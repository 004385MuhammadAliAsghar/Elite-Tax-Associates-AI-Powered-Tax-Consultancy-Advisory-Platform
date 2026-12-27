
package com.elitetaxassociates.backend.service;

import com.elitetaxassociates.backend.dto.InquiryNoteResponse;
import com.elitetaxassociates.backend.dto.InquiryRequest;
import com.elitetaxassociates.backend.dto.InquiryActivityResponse;
import com.elitetaxassociates.backend.entity.Inquiry;
import com.elitetaxassociates.backend.entity.InquiryActivity;
import com.elitetaxassociates.backend.entity.InquiryNote;
import com.elitetaxassociates.backend.entity.InquiryStatus;
import com.elitetaxassociates.backend.repository.InquiryActivityRepository;
import com.elitetaxassociates.backend.repository.InquiryNoteRepository;
import com.elitetaxassociates.backend.repository.InquiryRepository;

import jakarta.persistence.EntityNotFoundException;


import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class InquiryService {

    private final InquiryRepository inquiryRepository;
    private final InquiryNoteRepository inquiryNoteRepository;
    private final InquiryActivityRepository inquiryActivityRepository;

    public InquiryService(
            InquiryRepository inquiryRepository,
            InquiryNoteRepository inquiryNoteRepository,
            InquiryActivityRepository inquiryActivityRepository) {

        this.inquiryRepository = inquiryRepository;
        this.inquiryNoteRepository = inquiryNoteRepository;
        this.inquiryActivityRepository = inquiryActivityRepository;
    }

    // Record an activity for an inquiry
    private void recordActivity(
            Inquiry inquiry,
            String action,
            String description,
            String performedBy) {

        InquiryActivity activity = new InquiryActivity();

        activity.setInquiry(inquiry);
        activity.setAction(action);
        activity.setDescription(description);
        activity.setPerformedBy(performedBy);

        inquiryActivityRepository.save(activity);
    }

    // Submit a new public inquiry
    @Transactional
    public Inquiry createInquiry(InquiryRequest request) {

        Inquiry inquiry = new Inquiry();

        inquiry.setFullName(request.getFullName().trim());
        inquiry.setEmail(request.getEmail().trim());
        inquiry.setPhone(request.getPhone());
        inquiry.setServiceName(request.getServiceName());
        inquiry.setMessage(request.getMessage().trim());

        Inquiry savedInquiry = inquiryRepository.save(inquiry);

        recordActivity(
                savedInquiry,
                "CREATED",
                "New inquiry submitted through the website.",
                "PUBLIC"
        );

        return savedInquiry;
    }

    // Retrieve active inquiries
    public List<Inquiry> getAllInquiries() {

        return inquiryRepository.findByArchivedFalseOrderByCreatedAtDesc();
    }

    // Retrieve archived inquiries
    public List<Inquiry> getArchivedInquiries() {

        return inquiryRepository.findByArchivedTrueOrderByCreatedAtDesc();
    }

    // Update inquiry status
    @Transactional
    public Inquiry updateInquiryStatus(
            Long id,
            InquiryStatus newStatus,
            String performedBy) {

        Inquiry inquiry = findInquiry(id);

        InquiryStatus oldStatus = inquiry.getStatus();

        inquiry.setStatus(newStatus);

        Inquiry updatedInquiry = inquiryRepository.save(inquiry);

        recordActivity(
                updatedInquiry,
                "STATUS_CHANGED",
                "Status changed from " + oldStatus + " to " + newStatus + ".",
                performedBy
        );

        return updatedInquiry;
    }

    // Add a private admin note
    @Transactional
    public InquiryNoteResponse addNote(
            Long inquiryId,
            String noteText,
            String createdBy) {

        Inquiry inquiry = findInquiry(inquiryId);

        InquiryNote note = new InquiryNote();

        note.setInquiry(inquiry);
        note.setNote(noteText.trim());
        note.setCreatedBy(createdBy);

        InquiryNote savedNote = inquiryNoteRepository.save(note);

        recordActivity(
                inquiry,
                "NOTE_ADDED",
                "An internal note was added.",
                createdBy
        );

        return toNoteResponse(savedNote);
    }

    // Retrieve internal notes
    @Transactional(readOnly = true)
    public List<InquiryNoteResponse> getNotes(Long inquiryId) {

        findInquiry(inquiryId);

        return inquiryNoteRepository
                .findByInquiryIdOrderByCreatedAtDesc(inquiryId)
                .stream()
                .map(this::toNoteResponse)
                .toList();
    }

    // Retrieve inquiry activity history
    @Transactional(readOnly = true)
    public List<InquiryActivityResponse> getActivities(Long inquiryId) {

        findInquiry(inquiryId);

        return inquiryActivityRepository
                .findByInquiryIdOrderByCreatedAtDesc(inquiryId)
                .stream()
                .map(activity -> new InquiryActivityResponse(
                        activity.getId(),
                        activity.getAction(),
                        activity.getDescription(),
                        activity.getPerformedBy(),
                        activity.getCreatedAt()
                ))
                .toList();
    }

    // Archive an inquiry
    @Transactional
    public Inquiry archiveInquiry(Long id, String performedBy) {

        Inquiry inquiry = findInquiry(id);

        if (!inquiry.isArchived()) {

            inquiry.setArchived(true);
            inquiry.setArchivedAt(LocalDateTime.now());

            inquiryRepository.save(inquiry);

            recordActivity(
                    inquiry,
                    "ARCHIVED",
                    "Inquiry moved to the archive.",
                    performedBy
            );
        }

        return inquiry;
    }

    // Restore an archived inquiry
    @Transactional
    public Inquiry restoreInquiry(Long id, String performedBy) {

        Inquiry inquiry = findInquiry(id);

        if (inquiry.isArchived()) {

            inquiry.setArchived(false);
            inquiry.setArchivedAt(null);

            inquiryRepository.save(inquiry);

            recordActivity(
                    inquiry,
                    "RESTORED",
                    "Inquiry restored from the archive.",
                    performedBy
            );
        }

        return inquiry;
    }

    // Dashboard statistics
    
public Map<String, Long> getDashboardStats() {

    long totalInquiries = inquiryRepository.countByArchivedFalse();

    long newInquiries =
            inquiryRepository.countByStatusAndArchivedFalse(InquiryStatus.NEW);

    long inProgressInquiries =
            inquiryRepository.countByStatusAndArchivedFalse(InquiryStatus.IN_PROGRESS);

    long completedInquiries =
            inquiryRepository.countByStatusAndArchivedFalse(InquiryStatus.COMPLETED);

    long activeInquiries = inquiryRepository.countByArchivedFalse();

    long archivedInquiries = inquiryRepository.countByArchivedTrue();

    return Map.of(
            "totalInquiries", totalInquiries,
            "newInquiries", newInquiries,
            "inProgressInquiries", inProgressInquiries,
            "completedInquiries", completedInquiries,
            "activeInquiries", activeInquiries,
            "archivedInquiries", archivedInquiries
    );
}


    // Find inquiry or return 404
    private Inquiry findInquiry(Long id) {

        return inquiryRepository.findById(id)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Inquiry not found with ID: " + id
                        )
                );
    }

    // Convert note entity into a safe response
    private InquiryNoteResponse toNoteResponse(InquiryNote note) {

        return new InquiryNoteResponse(
                note.getId(),
                note.getNote(),
                note.getCreatedBy(),
                note.getCreatedAt()
        );
    }
}
