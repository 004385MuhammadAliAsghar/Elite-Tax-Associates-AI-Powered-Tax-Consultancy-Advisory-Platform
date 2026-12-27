
package com.elitetaxassociates.backend.dto;

import java.time.LocalDateTime;

public record InquiryNoteResponse(
        Long id,
        String note,
        String createdBy,
        LocalDateTime createdAt
) {
}
