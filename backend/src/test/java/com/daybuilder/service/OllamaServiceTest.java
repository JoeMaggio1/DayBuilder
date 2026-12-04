package com.daybuilder.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class OllamaServiceTest {

    @Test
    void groqRequiresApiKey() {
        OllamaService service = new OllamaService(
            "http://localhost:11434",
            "qwen2.5:3b",
            "groq",
            "",
            "openai/gpt-oss-20b"
        );

        IllegalStateException exception = assertThrows(
            IllegalStateException.class,
            () -> service.generate("Create a task")
        );

        assertEquals(
            "Groq API key is not configured.",
            exception.getMessage()
        );
    }

    @Test
    void rejectsUnsupportedProvider() {
        OllamaService service = new OllamaService(
            "http://localhost:11434",
            "qwen2.5:3b",
            "invalid-provider",
            "",
            "openai/gpt-oss-20b"
        );

        IllegalStateException exception = assertThrows(
            IllegalStateException.class,
            () -> service.generate("Create a task")
        );

        assertEquals(
            "Unsupported AI provider.",
            exception.getMessage()
        );
    }
}
