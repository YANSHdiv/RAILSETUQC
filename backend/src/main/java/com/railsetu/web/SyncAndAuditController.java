package com.railsetu.web;

import com.railsetu.config.JwtService.AuthenticatedPrincipal;
import com.railsetu.domain.LedgerEntry;
import com.railsetu.domain.NotificationEvent;
import com.railsetu.domain.Role;
import com.railsetu.repository.NotificationEventRepository;
import com.railsetu.service.IntegrityLedgerService;
import com.railsetu.service.IntegrityLedgerService.ChainVerificationResult;
import com.railsetu.service.RealtimeEventService;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class SyncAndAuditController {
    private final NotificationEventRepository notificationRepo;
    private final IntegrityLedgerService ledgerService;
    private final RealtimeEventService realtimeService;

    public SyncAndAuditController(
            NotificationEventRepository notificationRepo,
            IntegrityLedgerService ledgerService,
            RealtimeEventService realtimeService) {
        this.notificationRepo = notificationRepo;
        this.ledgerService = ledgerService;
        this.realtimeService = realtimeService;
    }

    @GetMapping("/notifications")
    public List<NotificationEvent> listNotifications(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        return notificationRepo.findAllByOrderByCreatedAtDesc().stream()
                .filter(n -> principal.role() == Role.CTL
                        || "ALL".equalsIgnoreCase(n.getTargetRole())
                        || principal.role().name().equalsIgnoreCase(n.getTargetRole()))
                .toList();
    }

    @PostMapping("/notifications/read-all")
    @Transactional
    public Map<String, String> markAllRead(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        List<NotificationEvent> all = listNotifications(principal);
        all.forEach(n -> n.setReadFlag(true));
        notificationRepo.saveAll(all);
        return Map.of("status", "OK");
    }

    @DeleteMapping("/notifications")
    @Transactional
    public Map<String, String> clearNotifications(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        List<NotificationEvent> scoped = listNotifications(principal);
        notificationRepo.deleteAll(scoped);
        return Map.of("status", "CLEARED");
    }

    @GetMapping("/ledger")
    public List<LedgerEntry> ledger() {
        return ledgerService.findAll();
    }

    @GetMapping("/ledger/verify")
    public ChainVerificationResult verifyLedger() {
        return ledgerService.verifyChain();
    }

    @GetMapping(value = "/stream/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream() {
        return realtimeService.subscribe();
    }
}
