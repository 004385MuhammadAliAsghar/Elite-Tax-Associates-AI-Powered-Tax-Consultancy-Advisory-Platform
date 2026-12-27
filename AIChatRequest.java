
package com.elitetaxassociates.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AIChatRequest(

        @NotBlank(message = "Please enter a message.")
        @Size(max = 1000, message = "Message cannot exceed 1000 characters.")
        String message

) {
}
