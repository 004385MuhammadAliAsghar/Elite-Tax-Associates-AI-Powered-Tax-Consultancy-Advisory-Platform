
package com.elitetaxassociates.backend.repository;

import com.elitetaxassociates.backend.entity.InquiryActivity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InquiryActivityRepository
        extends JpaRepository<InquiryActivity, Long> {

    List<InquiryActivity> findByInquiryIdOrderByCreatedAtDesc(Long inquiryId);
}
