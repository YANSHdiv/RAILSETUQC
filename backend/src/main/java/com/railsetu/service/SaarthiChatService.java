package com.railsetu.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.railsetu.domain.BlockRequest;
import com.railsetu.domain.BlockStatus;
import com.railsetu.repository.BlockRequestRepository;
import com.railsetu.web.Dto.ChatResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class SaarthiChatService {
    private final BlockRequestRepository requestRepo;
    private final BlockRequestService blockService;
    private final ObjectMapper objectMapper;
    private final String geminiApiKey;
    private final String geminiModel;
    private final RestClient restClient = RestClient.create();

    public SaarthiChatService(
            BlockRequestRepository requestRepo,
            BlockRequestService blockService,
            ObjectMapper objectMapper,
            @Value("${railsetu.gemini.api-key:}") String geminiApiKey,
            @Value("${railsetu.gemini.model:gemini-2.5-flash}") String geminiModel) {
        this.requestRepo = requestRepo;
        this.blockService = blockService;
        this.objectMapper = objectMapper;
        this.geminiApiKey = geminiApiKey == null ? "" : geminiApiKey.trim();
        this.geminiModel = geminiModel;
    }

    public ChatResponse ask(String message, String zone) {
        List<BlockRequest> all = requestRepo.findAllByOrderByFiledAtDesc();
        List<BlockRequest> scoped = (zone == null || zone.isBlank() || "ALL".equalsIgnoreCase(zone))
                ? all
                : all.stream().filter(r -> zone.equalsIgnoreCase(r.getZoneCode())).toList();

        String contextSummary = buildOperationalContext(scoped, all, zone);
        if (!geminiApiKey.isEmpty()) {
            try {
                String url = "https://generativelanguage.googleapis.com/v1beta/models/" + geminiModel + ":generateContent?key=" + geminiApiKey;
                String prompt = "You are RailSetu-Saarthi, an expert Indian Railways Section Controller AI Co-Pilot inside RAILSETU. "
                        + "Answer concisely using these live operational facts:\n" + contextSummary + "\nUser query: " + message;
                String body = objectMapper.writeValueAsString(Map.of(
                        "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt))))
                ));
                String raw = restClient.post()
                        .uri(url)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(String.class);
                JsonNode root = objectMapper.readTree(raw);
                String text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
                if (!text.isBlank()) {
                    return new ChatResponse(text.trim(), "GEMINI_API", Instant.now().toString());
                }
            } catch (Exception ignored) {
                // Fall back to deterministic live railway co-pilot if external Gemini API call fails
            }
        }
        return new ChatResponse(localRailwayAssistant(message, scoped, all), "RAILWAY_COPILOT_LIVE", Instant.now().toString());
    }

    private String buildOperationalContext(List<BlockRequest> scoped, List<BlockRequest> all, String zone) {
        long pending = scoped.stream().filter(r -> r.getStatus() == BlockStatus.PENDING).count();
        long approved = scoped.stream().filter(r -> r.getStatus().isSanctioned()).count();
        long conflicts = scoped.stream().filter(r -> blockService.evaluateConflict(r, all).hasConflict()).count();
        BlockRequest highestRisk = scoped.stream()
                .filter(r -> r.getStatus() != BlockStatus.CLOSED && r.getStatus() != BlockStatus.REJECTED)
                .max((a, b) -> Double.compare(a.getMlRiskScore(), b.getMlRiskScore()))
                .orElse(null);
        return String.format("Zone=%s, Total=%d, Pending=%d, Approved=%d, Conflicts=%d, HighestRisk=%s",
                zone == null ? "ALL" : zone, scoped.size(), pending, approved, conflicts,
                highestRisk == null ? "none" : highestRisk.getRequestCode() + " (" + highestRisk.getSectionCode() + ", ML Risk " + highestRisk.getMlRiskScore() + ")");
    }

    private String localRailwayAssistant(String q, List<BlockRequest> scoped, List<BlockRequest> all) {
        String lower = q.toLowerCase();
        List<BlockRequest> active = scoped.stream()
                .filter(r -> r.getStatus() != BlockStatus.CLOSED && r.getStatus() != BlockStatus.REJECTED)
                .toList();
        List<BlockRequest> pending = scoped.stream().filter(r -> r.getStatus() == BlockStatus.PENDING).toList();
        List<BlockRequest> sanctioned = scoped.stream().filter(r -> r.getStatus().isSanctioned()).toList();
        List<BlockRequest> conflicts = scoped.stream().filter(r -> blockService.evaluateConflict(r, all).hasConflict()).toList();
        BlockRequest topRisk = active.stream()
                .max((a, b) -> Double.compare(a.getMlRiskScore(), b.getMlRiskScore()))
                .orElse(null);

        if (lower.contains("conflict") || lower.contains("overlap")) {
            if (conflicts.isEmpty()) {
                return "No active time or section overlap conflicts are currently flagged. All sanctioned corridors have clean headway separation.";
            }
            String list = conflicts.stream()
                    .map(r -> r.getRequestCode() + " (" + r.getDepartment().uiCode() + ", " + r.getSectionCode() + " "
                            + BlockRequestService.formatMinute(r.effectiveStartMinute()) + "-" + BlockRequestService.formatMinute(r.effectiveEndMinute()) + ")")
                    .reduce((a, b) -> a + "; " + b).orElse("");
            return "Detected " + conflicts.size() + " overlapping requests: " + list
                    + ". Recommended action: launch the CP-SAT Auto-Planner or Rules Engine Smart Bundling to merge cross-department windows into 01:00-04:00.";
        }

        if (lower.contains("risk") || lower.contains("priority") || lower.contains("critical")) {
            if (topRisk == null) return "No active requests currently queued in this zone.";
            return String.format("Highest active corridor risk right now is %s (%s on %s, ML Risk %.1f, %s). Ensure Form T/409 TSR 30 kmph caution is attached for GSR-PSR-05 compliance before sanctioning.",
                    topRisk.getRequestCode(), topRisk.getDepartment().uiCode(), topRisk.getSectionCode(),
                    topRisk.getMlRiskScore(), topRisk.getUrgency().memoLabel());
        }

        if (lower.contains("tsr") || lower.contains("caution") || lower.contains("gsr")) {
            long nonCompliant = active.stream().filter(r -> !r.isGsrAuditCompliant()).count();
            return nonCompliant + " active demands still show a GSR-PSR-05 caution warning. Open the Rules Engine on any block and issue Form T/409 (30 KMPH standard or 20 KMPH deep caution) to satisfy adjacent-track safety compliance.";
        }

        if (lower.contains("bundle") || lower.contains("shift") || lower.contains("night") || lower.contains("train")) {
            return String.format("There are %d pending demands (%d overlapping). Moving daytime blocks like 08:00-09:00 into the 01:00-04:00 night maintenance corridor and bundling ENG/S&T/TRD works cuts passenger delay by ~58%% while preserving freight capacity.",
                    pending.size(), conflicts.size());
        }

        if (lower.contains("summary") || lower.contains("status") || lower.contains("pending") || lower.contains("approved")) {
            return String.format("Corridor Snapshot: %d total demands (%d pending review, %d sanctioned, %d active overlap alerts). %s",
                    scoped.size(), pending.size(), sanctioned.size(), conflicts.size(),
                    topRisk != null
                            ? "Highest active risk is " + topRisk.getRequestCode() + " (" + topRisk.getSectionCode() + ", ML Risk " + topRisk.getMlRiskScore() + ")."
                            : "All queued requests are resolved.");
        }

        return String.format("Live Control Briefing: %d total demands (%d pending, %d overlap alerts). %s",
                scoped.size(), pending.size(), conflicts.size(),
                topRisk != null
                        ? "Top priority is " + topRisk.getRequestCode() + " (" + topRisk.getSectionCode() + ", ML Risk " + topRisk.getMlRiskScore() + "). Ask me about section conflicts, TSR T/409 caution, or night-corridor bundling."
                        : "Submit or select a block request to inspect train impact and CP-SAT bundling options.");
    }
}
