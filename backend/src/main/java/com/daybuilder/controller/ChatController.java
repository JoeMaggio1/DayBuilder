package com.daybuilder.controller;

import com.daybuilder.dto.ChatRequest;
import com.daybuilder.dto.ChatResponse;
import com.daybuilder.service.AiTaskParserService;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/chat")
public class ChatController {

    private final AiTaskParserService parserService;

    public ChatController(AiTaskParserService parserService) {
        this.parserService = parserService;
    }

    @PostMapping("/parse")
    public ResponseEntity<?> parse(
        @RequestBody ChatRequest request
    ) {
        if (request.message() == null
            || request.message().isBlank()
            || request.message().length() > 2000
            || request.currentDate() == null) {

            return ResponseEntity.badRequest().body(
                Map.of("message", "Invalid planning message.")
            );
        }

        try {
            ChatResponse response = parserService.parse(request);
            return ResponseEntity.ok(response);

        } catch (IllegalStateException e) {
            return ResponseEntity
                .status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of(
                    "message",
                    "The planning assistant is temporarily unavailable."
                ));
        }
    }
}
