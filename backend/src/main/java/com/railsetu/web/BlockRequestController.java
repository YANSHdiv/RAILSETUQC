package com.railsetu.web;

import com.railsetu.config.DataSeeder;
import com.railsetu.config.JwtService.AuthenticatedPrincipal;
import com.railsetu.service.BlockRequestService;
import com.railsetu.service.RealtimeEventService;
import com.railsetu.web.Dto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/requests")
public class BlockRequestController {
    private final BlockRequestService service;
    private final DataSeeder seeder;
    private final RealtimeEventService realtimeService;

    public BlockRequestController(BlockRequestService service, DataSeeder seeder, RealtimeEventService realtimeService) {
        this.service = service;
        this.seeder = seeder;
        this.realtimeService = realtimeService;
    }

    @GetMapping
    public List<BlockRequestDto> list(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @RequestParam(defaultValue = "ALL") String zone,
            @RequestParam(required = false) String dept,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String section,
            @RequestParam(required = false) String urgency,
            @RequestParam(required = false) String q) {
        return service.listRequests(principal, zone, dept, status, section, urgency, q);
    }

    @GetMapping("/{requestCode}")
    public BlockRequestDto getOne(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @PathVariable String requestCode) {
        return service.getOne(principal, requestCode);
    }

    @GetMapping("/{requestCode}/impact")
    public TrainImpactResponse impact(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @PathVariable String requestCode) {
        return service.getTrainImpact(principal, requestCode);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ENG','ST','TRD')")
    public BlockRequestDto create(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @Valid @RequestBody CreateBlockRequest body) {
        return service.createRequest(principal, body);
    }

    @PostMapping("/{requestCode}/approve")
    @PreAuthorize("hasRole('CTL')")
    public BlockRequestDto approve(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @PathVariable String requestCode) {
        return service.approve(principal, requestCode);
    }

    @PostMapping("/{requestCode}/modify")
    @PreAuthorize("hasRole('CTL')")
    public BlockRequestDto modify(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @PathVariable String requestCode,
            @Valid @RequestBody ModifyBlockRequest body) {
        return service.modifyAndApprove(principal, requestCode, body);
    }

    @PostMapping("/{requestCode}/reject")
    @PreAuthorize("hasRole('CTL')")
    public BlockRequestDto reject(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @PathVariable String requestCode,
            @RequestBody(required = false) RejectBlockRequest body) {
        return service.reject(principal, requestCode, body == null ? null : body.reason());
    }

    @PostMapping("/{requestCode}/tsr")
    @PreAuthorize("hasRole('CTL')")
    public BlockRequestDto updateTsr(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @PathVariable String requestCode,
            @Valid @RequestBody UpdateTsrRequest body) {
        return service.updateTsr(principal, requestCode, body);
    }

    @PostMapping("/{requestCode}/bundle/{otherCode}")
    @PreAuthorize("hasRole('CTL')")
    public List<BlockRequestDto> bundleAndApproveBoth(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @PathVariable String requestCode,
            @PathVariable String otherCode) {
        return service.bundleAndApproveBoth(principal, requestCode, otherCode);
    }

    @PostMapping("/{requestCode}/close")
    public BlockRequestDto closeBlock(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @PathVariable String requestCode,
            @Valid @RequestBody SafetyCheckoutRequest body) {
        return service.closeBlock(principal, requestCode, body);
    }

    @DeleteMapping
    @PreAuthorize("hasRole('CTL')")
    public Map<String, String> clearAll(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        service.clearAll(principal);
        return Map.of("status", "CLEARED");
    }

    @PostMapping("/reset-demo")
    @PreAuthorize("hasRole('CTL')")
    public Map<String, String> resetDemo(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        service.clearAll(principal);
        seeder.seedInitialDemoOperationalData();
        realtimeService.broadcast("BLOCK_UPDATED", "RESET_DEMO");
        return Map.of("status", "SEEDED");
    }
}
