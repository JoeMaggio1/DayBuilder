package com.daybuilder.service;

import java.time.Duration;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class OllamaService {

    private final RestClient client;
    private final String model;

    public OllamaService(
        @Value("${ollama.url:http://localhost:11434}") String url,
        @Value("${ollama.model:qwen2.5:3b}") String model
    ) {
        this.model = model;

        SimpleClientHttpRequestFactory factory =
            new SimpleClientHttpRequestFactory();

        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(120));

        this.client = RestClient.builder()
            .baseUrl(url)
            .requestFactory(factory)
            .build();
    }

    public String generate(String prompt) {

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

    public record OllamaResponse(String response) {}
}
