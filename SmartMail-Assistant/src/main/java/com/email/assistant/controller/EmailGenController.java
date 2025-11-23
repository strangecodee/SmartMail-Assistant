package com.email.assistant.controller;

import com.email.assistant.model.EmailRequest;
import com.email.assistant.service.EmailGenService;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/email")
@CrossOrigin(origins = "*")
@AllArgsConstructor
@Slf4j
public class EmailGenController {

    private final EmailGenService emailGenService;

    @PostMapping("/generate")
    public ResponseEntity<?> generateEmail(@RequestBody EmailRequest emailRequest) {
        try {
            // Validate request
            if (emailRequest == null || emailRequest.getEmailContent() == null || 
                emailRequest.getEmailContent().trim().isEmpty()) {
                log.warn("Invalid email request received");
                return ResponseEntity.badRequest()
                    .body("Email content is required");
            }

            log.info("Generating email reply for content length: {}", 
                emailRequest.getEmailContent().length());
            
            String response = emailGenService.generateEmailReply(emailRequest);
            
            if (response == null || response.trim().isEmpty()) {
                log.warn("Empty response from email generation service");
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Failed to generate email reply: Empty response from AI service");
            }
            
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            log.error("Invalid argument: {}", e.getMessage(), e);
            return ResponseEntity.badRequest()
                .body("Invalid request: " + e.getMessage());
        } catch (Exception e) {
            log.error("Error generating email reply", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body("Error generating email reply: " + e.getMessage());
        }
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<String> handleException(Exception e) {
        log.error("Unhandled exception in controller", e);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body("Internal server error: " + e.getMessage());
    }
}
