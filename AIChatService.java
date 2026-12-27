
package com.elitetaxassociates.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Service
public class AIChatService {

    @Value("${gemini.api.key:}")
    private String apiKey;

    @Value("${gemini.api.url}")
    private String apiUrl;

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public AIChatService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;

        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(20))
                .build();
    }

    public String getAIReply(String message) {

        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException(
                    "Gemini API key is not configured."
            );
        }

        try {
            ObjectNode requestBody =
                    objectMapper.createObjectNode();

            // Correct Gemini system instruction property
            ObjectNode systemInstruction =
                    requestBody.putObject("systemInstruction");

            systemInstruction.putArray("parts")
                    .addObject()
                    .put("text", """
                        You are the Elite Tax Associates AI Tax Assistant.

                        You provide general information about Pakistani
                        taxation and Elite Tax Associates services.

                        Topics include:
                        - NTN registration
                        - Income tax filing
                        - Sales tax
                        - FBR procedures
                        - Tax compliance
                        - Business consultancy

                        IMPORTANT RULES:

                        1. Use simple, professional English.
                        2. Focus on Pakistan.
                        3. Never invent tax laws, tax rates,
                           deadlines or FBR procedures.
                        4. Recommend official FBR verification
                           for time-sensitive information.
                        5. Never guarantee tax outcomes.
                        6. Never request passwords, CNIC numbers,
                           bank details or confidential documents.
                        7. Refer complicated tax matters to a
                           qualified tax professional.
                        8. Admit uncertainty when necessary.
                        9. Do not present general information as
                           personalized tax or legal advice.
                        10. Keep answers clear and reasonably concise.
                        """);

            // User's message
            ObjectNode userContent =
                    requestBody.putArray("contents")
                            .addObject();

            userContent.put("role", "user");

            userContent.putArray("parts")
                    .addObject()
                    .put("text", message);

            // Do not set temperature for Gemini 3.6+
            // Use a reasonable response length.
            requestBody.putObject("generationConfig")
                    .put("maxOutputTokens", 700);

            String requestJson =
                    objectMapper.writeValueAsString(requestBody);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(apiUrl))
                    .timeout(Duration.ofSeconds(60))
                    .header("Content-Type", "application/json")
                    .header("x-goog-api-key", apiKey)
                    .POST(
                            HttpRequest.BodyPublishers.ofString(
                                    requestJson
                            )
                    )
                    .build();

            HttpResponse<String> response =
                    httpClient.send(
                            request,
                            HttpResponse.BodyHandlers.ofString()
                    );

            if (response.statusCode() < 200
                    || response.statusCode() >= 300) {

                System.err.println(
                        "Gemini API HTTP Status: "
                                + response.statusCode()
                );

                System.err.println(
                        "Gemini API Error: "
                                + response.body()
                );

                throw new RuntimeException(
                        "Gemini API request failed with HTTP "
                                + response.statusCode()
                );
            }

            JsonNode responseJson =
                    objectMapper.readTree(response.body());

            JsonNode candidates =
                    responseJson.path("candidates");

            if (!candidates.isArray()
                    || candidates.isEmpty()) {

                System.err.println(
                        "Gemini returned no candidates: "
                                + response.body()
                );

                throw new RuntimeException(
                        "Gemini did not generate a response."
                );
            }

            JsonNode candidate = candidates.get(0);

            String finishReason =
                    candidate.path("finishReason").asText("");

            if ("SAFETY".equals(finishReason)) {
                throw new RuntimeException(
                        "The request was blocked by AI safety filters."
                );
            }

            JsonNode parts =
                    candidate.path("content").path("parts");

            StringBuilder reply = new StringBuilder();

            for (JsonNode part : parts) {

                String text = part.path("text").asText("");

                if (!text.isBlank()) {
                    if (!reply.isEmpty()) {
                        reply.append("\n");
                    }

                    reply.append(text);
                }
            }

            if (reply.isEmpty()) {
                throw new RuntimeException(
                        "Gemini returned an empty response."
                );
            }

            return reply.toString();

        } catch (InterruptedException exception) {

            Thread.currentThread().interrupt();

            throw new RuntimeException(
                    "The AI request was interrupted."
            );

        } catch (Exception exception) {

            if (exception instanceof RuntimeException runtime) {
                throw runtime;
            }

            throw new RuntimeException(
                    "Unable to communicate with Gemini.",
                    exception
            );
        }
    }
}
