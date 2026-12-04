package com.daybuilder.service;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class OllamaService {

    private final RestClient client;
    private final RestClient groqClient;
    private final String model;
    private final String provider;
    private final String groqModel;
    private final String groqApiKey;

    public OllamaService(
        @Value("${ollama.url:http://localhost:11434}") String url,
        @Value("${ollama.model:qwen2.5:3b}") String model,
        @Value("${AI_PROVIDER:ollama}") String provider,
        @Value("${GROQ_API_KEY:}") String groqApiKey,
        @Value("${GROQ_MODEL:openai/gpt-oss-20b}") String groqModel
    ) {
        this.model = model;
        this.provider = provider;
        this.groqApiKey = groqApiKey;
        this.groqModel = groqModel;

        SimpleClientHttpRequestFactory factory =
            new SimpleClientHttpRequestFactory();

        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(120));

        this.client = RestClient.builder()
            .baseUrl(url)
            .requestFactory(factory)
            .build();

        this.groqClient = RestClient.builder()
            .baseUrl("https://api.groq.com/openai/v1")
            .requestFactory(factory)
            .build();
    }

    // Select the AI provider based on the environment.
    public String generate(String prompt) {
        if ("groq".equalsIgnoreCase(provider)) {
            return generateWithGroq(prompt);
        }

        if ("ollama".equalsIgnoreCase(provider)) {
            return generateWithOllama(prompt);
        }

        throw new IllegalStateException("Unsupported AI provider.");
    }

    // Use the local Ollama model during development.
    private String generateWithOllama(String prompt) {
        Map<String, Object> request = Map.of(
            "model", model,
            "prompt", prompt,
            "stream", false,
            "format", "json",
            "options", Map.of("temperature", 0)
        );

        OllamaResponse response = client.post()
            .uri("/api/generate")
            .body(request)
            .retrieve()
            .body(OllamaResponse.class);

        if (response == null || response.response() == null) {
            throw new IllegalStateException(
                "Ollama returned an empty response."
            );
        }

        return response.response();
    }

    // Use the hosted Groq API for cloud deployment.
    private String generateWithGroq(String prompt) {
        if (groqApiKey.isBlank()) {
            throw new IllegalStateException(
                "Groq API key is not configured."
            );
        }

        Map<String, Object> request = Map.of(
            "model", groqModel,
            "messages", List.of(
                Map.of("role", "user", "content", prompt)
            ),
            "temperature", 0,
            "stream", false,
            "response_format", Map.of("type", "json_object")
        );

        GroqResponse response = groqClient.post()
            .uri("/chat/completions")
            .headers(headers -> headers.setBearerAuth(groqApiKey))
            .body(request)
            .retrieve()
            .body(GroqResponse.class);

        if (response == null
            || response.choices() == null
            || response.choices().isEmpty()
            || response.choices().get(0).message() == null
            || response.choices().get(0).message().content() == null
            || response.choices().get(0).message().content().isBlank()) {
            throw new IllegalStateException(
                "Groq returned an empty response."
            );
        }

        return response.choices().get(0).message().content();
    }

    public record OllamaResponse(String response) {}

    public record GroqResponse(List<GroqChoice> choices) {}

    public record GroqChoice(GroqMessage message) {}

    public record GroqMessage(String content) {}
}
