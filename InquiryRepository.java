
package com.elitetaxassociates.backend.repository;

import com.elitetaxassociates.backend.entity.Inquiry;
import com.elitetaxassociates.backend.entity.InquiryStatus;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InquiryRepository
        extends JpaRepository<Inquiry, Long> {

    long countByStatus(InquiryStatus status);

    long countByArchivedFalse();

    long countByArchivedTrue();

    long countByStatusAndArchivedFalse(InquiryStatus status);

    List<Inquiry> findByArchivedFalseOrderByCreatedAtDesc();

    List<Inquiry> findByArchivedTrueOrderByCreatedAtDesc();
}
