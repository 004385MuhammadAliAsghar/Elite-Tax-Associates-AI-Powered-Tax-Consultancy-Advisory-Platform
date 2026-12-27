
package com.elitetaxassociates.backend.controller;

import com.elitetaxassociates.backend.dto.AIChatRequest;
import com.elitetaxassociates.backend.dto.AIChatResponse;
import com.elitetaxassociates.backend.service.AIChatService;

import jakarta.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AIChatController {

    private static final Logger logger =
            LoggerFactory.getLogger(AIChatController.class);

    private final AIChatService aiChatService;

    public AIChatController(AIChatService aiChatService) {
        this.aiChatService = aiChatService;
    }

    @PostMapping("/chat")
    public ResponseEntity<AIChatResponse> chat(
            @Valid @RequestBody AIChatRequest request) {

        try {

            String reply = aiChatService.getAIReply(request.message());

            return ResponseEntity.ok(
                    new AIChatResponse(true, reply)
            );

        } catch (IllegalStateException exception) {

            logger.error("AI service configuration error: {}",
                    exception.getMessage(), exception);

            return ResponseEntity
                    .status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(new AIChatResponse(
                            false,
                            "The AI service is not configured correctly."
                    ));

        } catch (Exception exception) {

            logger.error("Unexpected error while processing AI chat request",
                    exception);

            return ResponseEntity
                    .status(HttpStatus.BAD_GATEWAY)
                    .body(new AIChatResponse(
                            false,
                            "The AI assistant is temporarily unavailable. Please try again later."
                    ));
        }
    }
}
