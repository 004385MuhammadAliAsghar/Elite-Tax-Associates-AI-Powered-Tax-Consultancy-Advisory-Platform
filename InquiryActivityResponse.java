
package com.elitetaxassociates.backend.dto;

import java.time.LocalDateTime;

public record InquiryActivityResponse(
        Long id,
        String action,
        String description,
        String performedBy,
        LocalDateTime createdAt
) {
}
