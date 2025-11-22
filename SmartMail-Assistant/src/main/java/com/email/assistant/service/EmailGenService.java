package com.email.assistant.service;

import com.email.assistant.model.EmailRequest;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

@Service
public class EmailGenService {

  private final WebClient webClient;
  private final String apiKey;

  public EmailGenService(WebClient.Builder webClientBuilder,
      @Value("${gemini.api.url}") String baseUrl,
      @Value("${gemini.api.key}") String geminiApiKey) {
    this.apiKey = geminiApiKey;
    this.webClient = webClientBuilder.baseUrl(baseUrl).build();
  }

  public String generateEmailReply(EmailRequest emailRequest) {
    // Build prompt
    String prompt = buildPrompt(emailRequest);

    // Prepare JSON body - properly escape the prompt
    String escapedPrompt = escapeJsonString(prompt);
    String requestBody = String.format("""
        {
            "contents": [
              {
                "parts": [
                  {
                    "text": %s
                  }
                ]
              }
            ]
          }
        """, escapedPrompt);

    System.out.println("DEBUG: Sending to Gemini API:");
    System.out.println(requestBody);

    // Send API request
    String response = webClient.post()
        .uri(uriBuilder -> uriBuilder
            .path("/v1beta/models/gemini-2.5-flash:generateContent")
            .queryParam("key", apiKey)
            .build())
        .header("Content-Type", "application/json")
        .bodyValue(requestBody)
        .retrieve()
        .bodyToMono(String.class)
        .block();

    System.out.println("DEBUG: Gemini API response:");
    System.out.println(response);

    // Extract AI response
    return extractResponseContent(response);
  }

  private String escapeJsonString(String str) {
    ObjectMapper mapper = new ObjectMapper();
    try {
      // Use Jackson to properly escape the string for JSON
      return mapper.writeValueAsString(str);
    } catch (JsonProcessingException e) {
      // Fallback manual escaping
      return "\"" + str
          .replace("\\", "\\\\")
          .replace("\"", "\\\"")
          .replace("\n", "\\n")
          .replace("\r", "\\r")
          .replace("\t", "\\t") + "\"";
    }
  }

  private String extractResponseContent(String response) {
    try {
      ObjectMapper mapper = new ObjectMapper();
      JsonNode root = mapper.readTree(response);

      JsonNode textNode = root.path("candidates")
          .get(0)
          .path("content")
          .path("parts")
          .get(0)
          .path("text");

      return textNode.asText("No response generated");
    } catch (JsonProcessingException | NullPointerException e) {
      throw new RuntimeException("Failed to parse Gemini API response: " + e.getMessage(), e);
    }
  }

  private String buildPrompt(EmailRequest emailRequest) {
    StringBuilder prompt = new StringBuilder();
    prompt.append("Generate a professional email reply for the following email. ");

    if (emailRequest.getTone() != null && !emailRequest.getTone().isEmpty()) {
      prompt.append("Use a ").append(emailRequest.getTone()).append(" tone. ");
    }

    prompt.append("Original Email:\n").append(emailRequest.getEmailContent());
    return prompt.toString();
  }
}
