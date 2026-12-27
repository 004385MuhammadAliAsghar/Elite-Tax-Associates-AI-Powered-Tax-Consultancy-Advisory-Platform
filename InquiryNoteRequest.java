
package com.elitetaxassociates.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record InquiryNoteRequest(

        @NotBlank(message = "Note cannot be empty")
        @Size(max = 2000, message = "Note cannot exceed 2000 characters")
        String note

) {
}
