package com.railsetu.web;

import com.railsetu.config.JwtService.AuthenticatedPrincipal;
import com.railsetu.service.CpSatOptimizationService;
import com.railsetu.service.ExecutiveAnalyticsService;
import com.railsetu.service.SaarthiChatService;
import com.railsetu.web.Dto.*;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class OptimizationAndAnalyticsController {
    private final CpSatOptimizationService cpSatService;
    private final ExecutiveAnalyticsService analyticsService;
    private final SaarthiChatService chatService;

    public OptimizationAndAnalyticsController(
            CpSatOptimizationService cpSatService,
            ExecutiveAnalyticsService analyticsService,
            SaarthiChatService chatService) {
        this.cpSatService = cpSatService;
        this.analyticsService = analyticsService;
        this.chatService = chatService;
    }

    @PostMapping("/cp-sat/solve")
    @PreAuthorize("hasRole('CTL')")
    public CpSatSolveResponse solvePreview(@RequestBody(required = false) CpSatSolveRequest body) {
        double alpha = body == null ? 0.5 : body.alpha();
        String zone = body == null ? "ALL" : body.zone();
        return cpSatService.solvePreview(alpha, zone);
    }

    @PostMapping("/cp-sat/publish")
    @PreAuthorize("hasRole('CTL')")
    public CpSatSolveResponse publish(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @RequestBody(required = false) CpSatSolveRequest body) {
        double alpha = body == null ? 0.5 : body.alpha();
        String zone = body == null ? "ALL" : body.zone();
        return cpSatService.solveAndPublish(principal, alpha, zone);
    }

    @GetMapping("/analytics/impact")
    public ExecutiveAnalyticsResponse impact(@RequestParam(defaultValue = "ALL") String zone) {
        return analyticsService.compute(zone);
    }

    @PostMapping("/gemini/chat")
    public ChatResponse chat(@Valid @RequestBody ChatRequest body) {
        return chatService.ask(body.message(), body.zone());
    }
}
