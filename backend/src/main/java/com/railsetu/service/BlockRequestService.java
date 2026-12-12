package com.railsetu.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.railsetu.config.JwtService.AuthenticatedPrincipal;
import com.railsetu.domain.*;
import com.railsetu.repository.*;
import com.railsetu.web.Dto.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
public class BlockRequestService {
    private final BlockRequestRepository requestRepo;
    private final CorridorSectionRepository sectionRepo;
    private final DefectRecordRepository defectRepo;
    private final TrainScheduleRepository trainRepo;
    private final NotificationEventRepository notificationRepo;
    private final IntegrityLedgerService ledgerService;
    private final RealtimeEventService realtimeService;
    private final ObjectMapper objectMapper;
    private final Random random = new Random();

    public BlockRequestService(
            BlockRequestRepository requestRepo,
            CorridorSectionRepository sectionRepo,
            DefectRecordRepository defectRepo,
            TrainScheduleRepository trainRepo,
            NotificationEventRepository notificationRepo,
            IntegrityLedgerService ledgerService,
            RealtimeEventService realtimeService,
            ObjectMapper objectMapper) {
        this.requestRepo = requestRepo;
        this.sectionRepo = sectionRepo;
        this.defectRepo = defectRepo;
        this.trainRepo = trainRepo;
        this.notificationRepo = notificationRepo;
        this.ledgerService = ledgerService;
        this.realtimeService = realtimeService;
        this.objectMapper = objectMapper;
    }

    public List<BlockRequestDto> listRequests(AuthenticatedPrincipal principal, String zone, String deptFilter,
                                              String statusFilter, String sectionFilter, String urgencyFilter, String q) {
        List<BlockRequest> all = requestRepo.findAllByOrderByFiledAtDesc();
        List<BlockRequest> visible = all.stream()
                .filter(r -> principal.role() == Role.CTL || r.getDepartment() == principal.role().toDepartment())
                .filter(r -> zone == null || zone.isBlank() || "ALL".equalsIgnoreCase(zone) || zone.equalsIgnoreCase(r.getZoneCode()))
                .filter(r -> deptFilter == null || deptFilter.isBlank() || "ALL".equalsIgnoreCase(deptFilter)
                        || Department.fromAny(deptFilter) == r.getDepartment())
                .filter(r -> statusFilter == null || statusFilter.isBlank() || "ALL".equalsIgnoreCase(statusFilter)
                        || matchesStatus(r.getStatus(), statusFilter))
                .filter(r -> sectionFilter == null || sectionFilter.isBlank() || "ALL".equalsIgnoreCase(sectionFilter)
                        || sectionFilter.equalsIgnoreCase(r.getSectionCode()))
                .filter(r -> urgencyFilter == null || urgencyFilter.isBlank() || "ALL".equalsIgnoreCase(urgencyFilter)
                        || urgencyFilter.equalsIgnoreCase(r.getUrgency().name()))
                .filter(r -> matchesSearch(r, q))
                .toList();

        return visible.stream().map(r -> toDto(r, all)).toList();
    }

    public BlockRequestDto getOne(AuthenticatedPrincipal principal, String requestCode) {
        BlockRequest req = findByCode(requestCode);
        if (principal.role() != Role.CTL && req.getDepartment() != principal.role().toDepartment()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Department isolation enforced.");
        }
        return toDto(req, requestRepo.findAllByOrderByFiledAtDesc());
    }

    @Transactional
    public BlockRequestDto createRequest(AuthenticatedPrincipal principal, CreateBlockRequest body) {
        Department dept = principal.role().toDepartment();
        if (dept == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only ENG, S&T, or TRD officers may submit block requests.");
        }
        int startMin = parseMinute(body.startTime());
        int endMin = parseMinute(body.endTime());
        if (startMin == endMin) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start and end time cannot be identical.");
        }
        LocalDate date = LocalDate.parse(body.proposedDate());

        CorridorSection section = sectionRepo.findById(body.sectionCode()).orElse(null);
        String resolvedZone = section != null ? section.getZoneCode()
                : ("ALL".equalsIgnoreCase(body.zoneCode()) ? "NR" : body.zoneCode().toUpperCase());
        String division = section != null ? section.getDivision() : zoneToDivision(resolvedZone);
        String sectionLabel = section != null
                ? section.getLabel()
                : (body.customSectionLabel() != null && !body.customSectionLabel().isBlank()
                ? body.customSectionLabel().trim() : body.sectionCode());
        String stretch = (body.stationStretch() != null && !body.stationStretch().isBlank())
                ? body.stationStretch().trim()
                : (section != null ? section.getStartStation() + " \u2794 " + section.getEndStation() : "Station A \u2794 Station B");
        String kmRange = (body.kmRange() != null && !body.kmRange().isBlank())
                ? body.kmRange().trim()
                : (section != null ? String.format("KM %02d/00 - KM %02d/00", section.getKmStart(), section.getKmEnd()) : "KM 00/00 - KM 00/00");

        int durationMins = computeDuration(startMin, endMin);
        int paxDelay = computePassengerDelay(durationMins);
        int frtDelay = computeFreightDelay(durationMins);

        double risk = body.urgency().baseRisk();
        if (body.defectCode() != null && !body.defectCode().isBlank()) {
            DefectRecord d = defectRepo.findById(body.defectCode().trim()).orElse(null);
            if (d != null) {
                risk = Math.max(risk, Math.min(95.0, d.getRiskScore()));
            }
        }

        BlockRequest req = new BlockRequest();
        req.setRequestCode(generateRequestCode(dept));
        req.setDepartment(dept);
        req.setOfficerName(principal.displayName());
        req.setOfficerShortName(shortOfficer(principal.displayName(), principal.designation()));
        req.setOfficerCode(principal.officerCode());
        req.setZoneCode(resolvedZone);
        req.setDivisionName(division);
        req.setSectionCode(body.sectionCode().trim());
        req.setSectionLabel(sectionLabel);
        req.setStationStretch(stretch);
        req.setLineTrack(body.lineTrack() == null || body.lineTrack().isBlank() ? "Main Line" : body.lineTrack().trim());
        req.setKmRange(kmRange);
        req.setBlockType(body.blockType().trim());
        req.setProposedDate(date);
        req.setStartMinute(startMin);
        req.setEndMinute(endMin);
        req.setUrgency(body.urgency());
        req.setMachineryJson(writeJson(body.machinery() == null ? List.of() : body.machinery()));
        req.setDefectCode(body.defectCode() == null || body.defectCode().isBlank() ? null : body.defectCode().trim());
        req.setJustification(body.justification().trim());
        req.setStatus(BlockStatus.PENDING);
        req.setCollabDepartmentsJson("[\"" + dept.uiCode() + "\"]");
        req.setMlRiskScore(risk);
        req.setGsrAuditCompliant(false);
        req.setPassengerDelayMins(paxDelay);
        req.setFreightDelayMins(frtDelay);
        Instant now = Instant.now();
        req.setFiledAt(now);
        req.setUpdatedAt(now);

        BlockRequest saved = requestRepo.save(req);

        notificationRepo.save(new NotificationEvent(
                "CTL",
                saved.getRequestCode(),
                "BLOCK_REQUEST",
                "New " + dept.uiCode() + " Requisition Filed",
                saved.getRequestCode() + " on " + saved.getSectionCode() + " (" + formatMinute(startMin) + "-" + formatMinute(endMin) + ") awaiting control review.",
                now
        ));

        ledgerService.append(
                "BLOCK_REQUEST",
                saved.getRequestCode(),
                dept.uiCode(),
                principal.displayName(),
                now,
                "section=" + saved.getSectionCode() + ",window=" + formatMinute(startMin) + "-" + formatMinute(endMin) + ",urgency=" + saved.getUrgency()
        );
        realtimeService.broadcast("BLOCK_REQUEST", saved.getRequestCode());
        return toDto(saved, requestRepo.findAllByOrderByFiledAtDesc());
    }

    @Transactional
    public BlockRequestDto approve(AuthenticatedPrincipal principal, String requestCode) {
        BlockRequest req = findByCode(requestCode);
        Instant now = Instant.now();
        req.setStatus(BlockStatus.APPROVED);
        req.setGrantedStartMinute(req.getStartMinute());
        req.setGrantedEndMinute(req.getEndMinute());
        req.setUpdatedAt(now);
        requestRepo.save(req);

        notificationRepo.save(new NotificationEvent(
                req.getDepartment().name(),
                req.getRequestCode(),
                "BLOCK_APPROVED",
                "Requisition Sanctioned",
                req.getRequestCode() + " (" + req.getSectionCode() + ") approved for " + formatMinute(req.getStartMinute()) + " - " + formatMinute(req.getEndMinute()) + ".",
                now
        ));
        ledgerService.append("BLOCK_APPROVED", req.getRequestCode(), req.getDepartment().uiCode(),
                principal.displayName(), now, "status=APPROVED,window=" + formatMinute(req.getStartMinute()) + "-" + formatMinute(req.getEndMinute()));
        realtimeService.broadcast("BLOCK_APPROVED", req.getRequestCode());
        return toDto(req, requestRepo.findAllByOrderByFiledAtDesc());
    }

    @Transactional
    public BlockRequestDto modifyAndApprove(AuthenticatedPrincipal principal, String requestCode, ModifyBlockRequest body) {
        BlockRequest req = findByCode(requestCode);
        int gStart = parseMinute(body.startTime());
        int gEnd = parseMinute(body.endTime());
        if (gStart == gEnd) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Granted start and end time cannot match.");
        }
        int dur = computeDuration(gStart, gEnd);
        Instant now = Instant.now();
        req.setGrantedStartMinute(gStart);
        req.setGrantedEndMinute(gEnd);
        req.setPassengerDelayMins(computePassengerDelay(dur));
        req.setFreightDelayMins(computeFreightDelay(dur));
        req.setModificationReason(body.modificationReason().trim());
        if (body.tsrOrder() != null && !body.tsrOrder().isBlank()) {
            req.setTsrOrder(body.tsrOrder().trim());
            req.setGsrAuditCompliant(true);
        }
        req.setStatus(BlockStatus.MODIFIED_APPROVED);
        req.setUpdatedAt(now);
        requestRepo.save(req);

        notificationRepo.save(new NotificationEvent(
                req.getDepartment().name(),
                req.getRequestCode(),
                "BLOCK_MODIFIED",
                "Requisition Modified & Sanctioned",
                req.getRequestCode() + " shifted to " + formatMinute(gStart) + " - " + formatMinute(gEnd) + ". Reason: " + req.getModificationReason(),
                now
        ));
        ledgerService.append("APPROVAL", req.getRequestCode(), req.getDepartment().uiCode(),
                principal.displayName(), now, "status=MODIFIED_APPROVED,granted=" + formatMinute(gStart) + "-" + formatMinute(gEnd));
        realtimeService.broadcast("BLOCK_MODIFIED", req.getRequestCode());
        return toDto(req, requestRepo.findAllByOrderByFiledAtDesc());
    }

    @Transactional
    public BlockRequestDto reject(AuthenticatedPrincipal principal, String requestCode, String reason) {
        BlockRequest req = findByCode(requestCode);
        Instant now = Instant.now();
        req.setStatus(BlockStatus.REJECTED);
        req.setModificationReason(reason == null || reason.isBlank() ? "Regretted due to corridor path congestion." : reason.trim());
        req.setUpdatedAt(now);
        requestRepo.save(req);

        notificationRepo.save(new NotificationEvent(
                req.getDepartment().name(),
                req.getRequestCode(),
                "BLOCK_REJECTED",
                "Requisition Rejected",
                req.getRequestCode() + " regretted: " + req.getModificationReason(),
                now
        ));
        ledgerService.append("REJECTION", req.getRequestCode(), req.getDepartment().uiCode(),
                principal.displayName(), now, "status=REJECTED,reason=" + req.getModificationReason());
        realtimeService.broadcast("BLOCK_REJECTED", req.getRequestCode());
        return toDto(req, requestRepo.findAllByOrderByFiledAtDesc());
    }

    @Transactional
    public BlockRequestDto updateTsr(AuthenticatedPrincipal principal, String requestCode, UpdateTsrRequest body) {
        BlockRequest req = findByCode(requestCode);
        Instant now = Instant.now();
        req.setTsrOrder(body.tsrOrder().trim());
        req.setGsrAuditCompliant(true);
        req.setUpdatedAt(now);
        requestRepo.save(req);

        notificationRepo.save(new NotificationEvent(
                req.getDepartment().name(),
                req.getRequestCode(),
                "TSR_ISSUED",
                "Form T/409 TSR Issued",
                "TSR Caution updated for " + req.getRequestCode() + ": " + req.getTsrOrder(),
                now
        ));
        ledgerService.append("APPROVAL", req.getRequestCode(), req.getDepartment().uiCode(),
                principal.displayName(), now, "tsr=" + req.getTsrOrder());
        realtimeService.broadcast("BLOCK_UPDATED", req.getRequestCode());
        return toDto(req, requestRepo.findAllByOrderByFiledAtDesc());
    }

    @Transactional
    public List<BlockRequestDto> bundleAndApproveBoth(AuthenticatedPrincipal principal, String idA, String idB) {
        BlockRequest a = findByCode(idA);
        BlockRequest b = findByCode(idB);
        Instant now = Instant.now();
        String bundleId = "BUNDLE-" + a.getDepartment().bundleToken() + "-" + b.getDepartment().bundleToken()
                + "-" + (1000 + random.nextInt(9000));
        int start = Math.min(a.effectiveStartMinute(), b.effectiveStartMinute());
        int end = Math.max(a.effectiveEndMinute(), b.effectiveEndMinute());
        if (end - start > 240) {
            start = 60;  // 01:00
            end = 240;   // 04:00 night corridor
        }
        String collab = writeJson(List.of(a.getDepartment().uiCode(), b.getDepartment().uiCode()));
        for (BlockRequest r : List.of(a, b)) {
            r.setBundleId(bundleId);
            r.setCollabDepartmentsJson(collab);
            r.setGrantedStartMinute(start);
            r.setGrantedEndMinute(end);
            r.setStatus(r.getStartMinute() == start && r.getEndMinute() == end
                    ? BlockStatus.APPROVED : BlockStatus.MODIFIED_APPROVED);
            int dur = computeDuration(start, end);
            r.setPassengerDelayMins(computePassengerDelay(dur));
            r.setFreightDelayMins(computeFreightDelay(dur));
            r.setModificationReason("Smart-bundled under " + bundleId + " for shared shadow corridor.");
            r.setUpdatedAt(now);
            requestRepo.save(r);

            notificationRepo.save(new NotificationEvent(
                    r.getDepartment().name(),
                    r.getRequestCode(),
                    "CORRIDOR_BUNDLED",
                    "Corridor Bundling Sanctioned",
                    r.getRequestCode() + " bundled as " + bundleId + " (" + formatMinute(start) + "-" + formatMinute(end) + ").",
                    now
            ));
        }
        ledgerService.append("BLOCK_APPROVED", bundleId, a.getDepartment().uiCode() + "+" + b.getDepartment().uiCode(),
                principal.displayName(), now, "bundle=" + bundleId + ",requests=" + a.getRequestCode() + "+" + b.getRequestCode());
        realtimeService.broadcast("BLOCK_APPROVED", bundleId);
        List<BlockRequest> all = requestRepo.findAllByOrderByFiledAtDesc();
        return List.of(toDto(a, all), toDto(b, all));
    }

    @Transactional
    public BlockRequestDto closeBlock(AuthenticatedPrincipal principal, String requestCode, SafetyCheckoutRequest body) {
        BlockRequest req = findByCode(requestCode);
        if (principal.role() != Role.CTL && req.getDepartment() != principal.role().toDepartment()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cannot close another department's block.");
        }
        if (!req.getStatus().isSanctioned()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only approved blocks can undergo safety checkout.");
        }
        if (!body.lineCleared() || !body.toolsRemoved() || !body.powerRestored()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "All 3 physical safety certifications are mandatory.");
        }
        Instant now = Instant.now();
        req.setStatus(BlockStatus.CLOSED);
        req.setSafetyChecklistJson(writeJson(Map.of(
                "lineCleared", body.lineCleared(),
                "toolsRemoved", body.toolsRemoved(),
                "powerRestored", body.powerRestored()
        )));
        req.setFitCertificateRemarks(body.remarks().trim());
        req.setUpdatedAt(now);
        requestRepo.save(req);

        notificationRepo.save(new NotificationEvent(
                "ALL",
                req.getRequestCode(),
                "BLOCK_CLOSED",
                "Requisition Closed — Safety Clearance Issued",
                req.getRequestCode() + " cleared by " + principal.displayName() + ": " + req.getFitCertificateRemarks(),
                now
        ));
        ledgerService.append("EMERGENCY_SIGN_OFF", req.getRequestCode(), req.getDepartment().uiCode(),
                principal.displayName(), now, "status=CLOSED,fit=" + req.getFitCertificateRemarks());
        realtimeService.broadcast("BLOCK_CLOSED", req.getRequestCode());
        return toDto(req, requestRepo.findAllByOrderByFiledAtDesc());
    }

    @Transactional
    public void clearAll(AuthenticatedPrincipal principal) {
        requestRepo.deleteAll();
        Instant now = Instant.now();
        ledgerService.append("REJECTION", "ALL-CLEARED", "CTL", principal.displayName(), now, "action=CLEAR_ALL_REQUESTS");
        realtimeService.broadcast("BLOCK_UPDATED", "ALL");
    }

    public TrainImpactResponse getTrainImpact(AuthenticatedPrincipal principal, String requestCode) {
        BlockRequest req = findByCode(requestCode);
        if (principal.role() != Role.CTL && req.getDepartment() != principal.role().toDepartment()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied.");
        }
        CorridorSection sec = sectionRepo.findById(req.getSectionCode()).orElse(null);
        List<TrainSchedule> sectionTrains = trainRepo.findBySectionCodeOrderByDepartureMinuteAsc(req.getSectionCode());
        if (sectionTrains.isEmpty()) {
            sectionTrains = trainRepo.findByZoneCodeOrderByDepartureMinuteAsc(req.getZoneCode());
        }
        int start = req.effectiveStartMinute();
        int end = req.effectiveEndMinute();
        List<AffectedTrainRow> affected = new ArrayList<>();
        for (TrainSchedule t : sectionTrains) {
            if (windowsOverlap(start, end, t.getDepartureMinute(), t.getArrivalMinute())) {
                String delayReg = t.getCategory().contains("Freight")
                        ? "+" + Math.max(15, req.getFreightDelayMins() / 2) + " min freight hold"
                        : "+" + Math.max(6, req.getPassengerDelayMins() / 3) + " min path regulation";
                String mitigation = t.getCategory().contains("Express")
                        ? "Single-line caution pass (Form T/409)"
                        : (t.getCategory().contains("Freight") ? "Stabled at adjacent loop siding" : "Controlled diversion / caution 30 kmph");
                affected.add(new AffectedTrainRow(
                        t.getTrainNumber(),
                        t.getTrainName(),
                        t.getCategory(),
                        t.getOriginStation() + " \u2192 " + t.getDestStation(),
                        formatMinute(t.getDepartureMinute()) + " - " + formatMinute(t.getArrivalMinute()),
                        delayReg,
                        mitigation
                ));
            }
        }
        int dailyTrains = Math.max(sectionTrains.size(), 24);
        int maxCap = sec != null ? sec.getMaxHourlyCapacity() : 14;
        int utilPct = Math.min(98, (int) Math.round((dailyTrains / (maxCap * 2.5)) * 100.0));
        return new TrainImpactResponse(
                req.getRequestCode(),
                req.getSectionCode(),
                req.getSectionLabel(),
                sec != null ? sec.getLineType() : "Double Line Electrified",
                sec != null ? sec.getTotalTracks() : 2,
                maxCap,
                sec != null ? sec.getCriticality() : "High Density Trunk",
                utilPct,
                dailyTrains,
                affected.size(),
                start >= 60 && end <= 270 ? "15 min Night Buffer" : "8 min Peak Cushion",
                req.getPassengerDelayMins(),
                req.getFreightDelayMins(),
                affected.stream().limit(25).toList()
        );
    }

    public ConflictDetail evaluateConflict(BlockRequest req, List<BlockRequest> all) {
        if (!req.getStatus().isActiveOnCorridor()) {
            return new ConflictDetail(false, "NONE", "No Conflict", null, null);
        }
        for (BlockRequest other : all) {
            if (other.getRequestCode().equals(req.getRequestCode()) || !other.getStatus().isActiveOnCorridor()) {
                continue;
            }
            if (!other.getProposedDate().equals(req.getProposedDate())) {
                continue;
            }
            boolean timeOverlap = windowsOverlap(
                    req.effectiveStartMinute(), req.effectiveEndMinute(),
                    other.effectiveStartMinute(), other.effectiveEndMinute()
            );
            if (!timeOverlap) {
                continue;
            }
            boolean sameSection = other.getSectionCode().equalsIgnoreCase(req.getSectionCode());
            boolean junctionAdjacentPending = req.getStatus() == BlockStatus.PENDING
                    && shareJunctionStation(req.getSectionCode(), other.getSectionCode());
            if (sameSection || junctionAdjacentPending) {
                return new ConflictDetail(
                        true,
                        sameSection ? "SECTION_OVERLAP" : "CORRIDOR_TIME_OVERLAP",
                        "Attention: Time & Section Overlap",
                        other.getRequestCode(),
                        "Overlaps with " + other.getRequestCode() + " (" + other.getDepartment().uiCode() + ", "
                                + other.getSectionCode() + ", " + formatMinute(other.effectiveStartMinute()) + "-"
                                + formatMinute(other.effectiveEndMinute()) + "). Consider CP-SAT corridor bundling or shifting to 01:00-04:00."
                );
            }
        }
        return new ConflictDetail(false, "NONE", "No Conflict", null, null);
    }

    private boolean shareJunctionStation(String secA, String secB) {
        if (secA == null || secB == null || !secA.contains("-") || !secB.contains("-")) {
            return false;
        }
        String[] a = secA.toUpperCase().split("-");
        String[] b = secB.toUpperCase().split("-");
        for (String sa : a) {
            for (String sb : b) {
                if (sa.equals(sb)) return true;
            }
        }
        return false;
    }

    public BlockRequestDto toDto(BlockRequest r, List<BlockRequest> all) {
        List<String> machinery = readStringList(r.getMachineryJson());
        List<String> collab = readStringList(r.getCollabDepartmentsJson());
        if (collab.isEmpty()) {
            collab = List.of(r.getDepartment().uiCode());
        }
        String riskTier = r.getMlRiskScore() >= 70.0 ? "HIGH" : (r.getMlRiskScore() >= 45.0 ? "MEDIUM" : "LOW");
        return new BlockRequestDto(
                r.getId(),
                r.getRequestCode(),
                r.getDepartment().uiCode(),
                r.getOfficerName(),
                r.getOfficerShortName(),
                r.getOfficerCode(),
                r.getZoneCode(),
                r.getDivisionName(),
                r.getSectionCode(),
                r.getSectionLabel(),
                r.getStationStretch(),
                r.getLineTrack(),
                r.getKmRange(),
                r.getBlockType(),
                r.getProposedDate().toString(),
                formatMinute(r.getStartMinute()),
                formatMinute(r.getEndMinute()),
                r.getStartMinute(),
                r.getEndMinute(),
                r.requestedDurationMinutes(),
                r.getGrantedStartMinute() != null ? formatMinute(r.getGrantedStartMinute()) : null,
                r.getGrantedEndMinute() != null ? formatMinute(r.getGrantedEndMinute()) : null,
                r.getGrantedStartMinute(),
                r.getGrantedEndMinute(),
                r.effectiveDurationMinutes(),
                r.getUrgency().name(),
                r.getUrgency().label(),
                r.getUrgency().memoLabel(),
                machinery,
                r.getDefectCode(),
                r.getJustification(),
                r.getStatus().name(),
                r.getStatus().label(),
                r.getBundleId(),
                collab,
                r.getMlRiskScore(),
                riskTier,
                r.getTsrOrder(),
                r.isGsrAuditCompliant(),
                r.getModificationReason(),
                r.getPassengerDelayMins(),
                r.getFreightDelayMins(),
                r.getFitCertificateRemarks(),
                evaluateConflict(r, all),
                r.getFiledAt().toString(),
                r.getUpdatedAt().toString()
        );
    }

    public BlockRequest findByCode(String requestCode) {
        return requestRepo.findByRequestCode(requestCode)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found: " + requestCode));
    }

    public static int parseMinute(String hhmm) {
        if (hhmm == null || !hhmm.contains(":")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid time format (expected HH:mm): " + hhmm);
        }
        String[] parts = hhmm.trim().split(":");
        int h = Integer.parseInt(parts[0]);
        int m = Integer.parseInt(parts[1]);
        if (h < 0 || h > 23 || m < 0 || m > 59) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Time out of range: " + hhmm);
        }
        return h * 60 + m;
    }

    public static String formatMinute(int minute) {
        int m = ((minute % 1440) + 1440) % 1440;
        return String.format("%02d:%02d", m / 60, m % 60);
    }

    public static int computeDuration(int startMinute, int endMinute) {
        int d = endMinute - startMinute;
        return d > 0 ? d : d + 1440;
    }

    public static int computePassengerDelay(int durationMins) {
        return (int) Math.round((durationMins / 60.0) * 12.0);
    }

    public static int computeFreightDelay(int durationMins) {
        return (int) Math.round((durationMins / 60.0) * 25.0);
    }

    public static boolean windowsOverlap(int s1, int e1, int s2, int e2) {
        int aEnd = e1 > s1 ? e1 : e1 + 1440;
        int bEnd = e2 > s2 ? e2 : e2 + 1440;
        return s1 < bEnd && s2 < aEnd;
    }

    private boolean matchesStatus(BlockStatus status, String filter) {
        String f = filter.trim().toUpperCase();
        if ("MODIFIED".equals(f)) return status == BlockStatus.MODIFIED_APPROVED;
        if ("COMPLETED".equals(f)) return status == BlockStatus.CLOSED;
        return status.name().equalsIgnoreCase(f);
    }

    private boolean matchesSearch(BlockRequest r, String q) {
        if (q == null || q.isBlank()) return true;
        String needle = q.trim().toLowerCase();
        return r.getRequestCode().toLowerCase().contains(needle)
                || r.getOfficerName().toLowerCase().contains(needle)
                || r.getSectionCode().toLowerCase().contains(needle)
                || r.getSectionLabel().toLowerCase().contains(needle)
                || r.getBlockType().toLowerCase().contains(needle)
                || r.getJustification().toLowerCase().contains(needle)
                || (r.getBundleId() != null && r.getBundleId().toLowerCase().contains(needle));
    }

    private String generateRequestCode(Department dept) {
        for (int i = 0; i < 10; i++) {
            int suffix = 100 + random.nextInt(900);
            String code = "REQ-" + dept.uiCode() + "-2026-" + suffix;
            if (requestRepo.findByRequestCode(code).isEmpty()) {
                return code;
            }
        }
        return "REQ-" + dept.uiCode() + "-2026-" + (System.currentTimeMillis() % 10000);
    }

    private String shortOfficer(String name, String designation) {
        String firstTwo = name.contains(" ") ? String.join(" ", Arrays.stream(name.split(" ")).limit(2).toList()) : name;
        String shortDesig = designation.contains("(") ? designation.substring(0, designation.indexOf("(")) : designation;
        return firstTwo + " (" + shortDesig + ")";
    }

    private String zoneToDivision(String zone) {
        return switch (zone.toUpperCase()) {
            case "NR" -> "Delhi (DLI)";
            case "WR" -> "Mumbai Central (MMCT)";
            case "CR" -> "Pune (PA)";
            case "ER" -> "Sealdah (SDAH)";
            case "SR" -> "Chennai (MAS)";
            default -> "Delhi (DLI)";
        };
    }

    public List<String> readStringList(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return List.of();
        }
    }

    public String writeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            return "[]";
        }
    }
}
