
package com.elitetaxassociates.backend.repository;

import com.elitetaxassociates.backend.entity.InquiryNote;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InquiryNoteRepository
        extends JpaRepository<InquiryNote, Long> {

    List<InquiryNote> findByInquiryIdOrderByCreatedAtDesc(Long inquiryId);
}
