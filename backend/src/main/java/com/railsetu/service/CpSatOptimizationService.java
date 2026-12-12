package com.railsetu.service;

import com.google.ortools.Loader;
import com.google.ortools.sat.CpModel;
import com.google.ortools.sat.CpSolver;
import com.google.ortools.sat.CpSolverStatus;
import com.google.ortools.sat.LinearExpr;
import com.google.ortools.sat.LinearExprBuilder;
import com.google.ortools.sat.Literal;
import com.railsetu.config.JwtService.AuthenticatedPrincipal;
import com.railsetu.domain.*;
import com.railsetu.repository.BlockRequestRepository;
import com.railsetu.repository.NotificationEventRepository;
import com.railsetu.repository.TrainScheduleRepository;
import com.railsetu.web.Dto.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
public class CpSatOptimizationService {
    private static final AtomicBoolean ORTOOLS_INIT = new AtomicBoolean(false);
    private static volatile boolean ortoolsAvailable = false;

    private final BlockRequestRepository requestRepo;
    private final TrainScheduleRepository trainRepo;
    private final NotificationEventRepository notificationRepo;
    private final IntegrityLedgerService ledgerService;
    private final RealtimeEventService realtimeService;
    private final BlockRequestService blockService;
    private final Random random = new Random(2026);

    public CpSatOptimizationService(
            BlockRequestRepository requestRepo,
            TrainScheduleRepository trainRepo,
            NotificationEventRepository notificationRepo,
            IntegrityLedgerService ledgerService,
            RealtimeEventService realtimeService,
            BlockRequestService blockService) {
        this.requestRepo = requestRepo;
        this.trainRepo = trainRepo;
        this.notificationRepo = notificationRepo;
        this.ledgerService = ledgerService;
        this.realtimeService = realtimeService;
        this.blockService = blockService;
    }

    private synchronized boolean ensureOrToolsLoaded() {
        if (!ORTOOLS_INIT.getAndSet(true)) {
            try {
                Loader.loadNativeLibraries();
                ortoolsAvailable = true;
            } catch (Throwable t) {
                ortoolsAvailable = false;
            }
        }
        return ortoolsAvailable;
    }

    public CpSatSolveResponse solvePreview(double rawAlpha, String zone) {
        double alpha = Math.max(0.0, Math.min(1.0, rawAlpha));
        String activeZone = (zone == null || zone.isBlank()) ? "ALL" : zone.toUpperCase();

        List<BlockRequest> pending = requestRepo.findAllByOrderByFiledAtDesc().stream()
                .filter(r -> r.getStatus() == BlockStatus.PENDING)
                .filter(r -> "ALL".equals(activeZone) || activeZone.equalsIgnoreCase(r.getZoneCode()))
                .toList();

        if (pending.isEmpty()) {
            return new CpSatSolveResponse(
                    ensureOrToolsLoaded() ? "OR-TOOLS-CP-SAT" : "JAVA-CP-FALLBACK",
                    alpha, 0, 0, 0, 0, 0, List.of(),
                    "No pending block demands available to optimize in this view."
            );
        }

        List<GroupCandidate> groups = buildCompatibleGroups(pending);
        List<TrainSchedule> allTrains = trainRepo.findAll();

        // Candidate slots per group: [0] original merged window, [1] night corridor 01:00-04:00, [2] early night 00:30-03:00
        int[][] slotWindows = new int[groups.size()][];
        int[][] slotStart = new int[groups.size()][3];
        int[][] slotEnd = new int[groups.size()][3];
        long[][] slotScore = new long[groups.size()][3];
        int[][] slotPaxDelay = new int[groups.size()][3];
        int[][] slotFrtDelay = new int[groups.size()][3];

        for (int g = 0; g < groups.size(); g++) {
            GroupCandidate gc = groups.get(g);
            int origStart = gc.requests().stream().mapToInt(BlockRequest::getStartMinute).min().orElse(60);
            int origEnd = gc.requests().stream().mapToInt(BlockRequest::getEndMinute).max().orElse(240);
            if (origEnd <= origStart) origEnd = origStart + 180;

            slotStart[g][0] = origStart;
            slotEnd[g][0] = Math.min(1439, origEnd);
            slotStart[g][1] = 60;  // 01:00
            slotEnd[g][1] = 240;   // 04:00
            slotStart[g][2] = 30;  // 00:30
            slotEnd[g][2] = 210;   // 03:30
            slotWindows[g] = new int[]{0, 1, 2};

            double avgUrgency = gc.requests().stream()
                    .mapToDouble(r -> r.getUrgency() == Urgency.CRITICAL ? 100.0 : (r.getUrgency() == Urgency.PRIORITY ? 65.0 : 35.0))
                    .average().orElse(35.0);
            int bundleBonus = gc.requests().size() >= 3 ? 120 : (gc.requests().size() == 2 ? 70 : 15);

            for (int s = 0; s < 3; s++) {
                int st = slotStart[g][s];
                int en = slotEnd[g][s];
                int pax = estimateWindowTrainDelay(gc, allTrains, st, en, true);
                int frt = estimateWindowTrainDelay(gc, allTrains, st, en, false);
                slotPaxDelay[g][s] = pax;
                slotFrtDelay[g][s] = frt;

                long throughputScore = Math.round((1.0 - alpha) * (avgUrgency + bundleBonus + (s == 0 ? 15 : 5)));
                long punctualityPenalty = Math.round(alpha * (pax * 2.5 + frt * 0.8));
                slotScore[g][s] = throughputScore - punctualityPenalty + (s == 1 ? 8 : 0);
            }
        }

        int[] chosenSlots = new int[groups.size()];
        String engineName;
        if (ensureOrToolsLoaded()) {
            engineName = "OR-TOOLS-CP-SAT";
            chosenSlots = solveWithOrTools(groups, slotStart, slotEnd, slotScore);
        } else {
            engineName = "JAVA-CP-FALLBACK";
            chosenSlots = solveFallback(groups, slotStart, slotEnd, slotScore);
        }

        List<CpSatBundleProposal> proposals = new ArrayList<>();
        int totalPaxBefore = 0;
        int totalPaxAfter = 0;
        int bundledGroups = 0;

        for (int g = 0; g < groups.size(); g++) {
            GroupCandidate gc = groups.get(g);
            int chosen = chosenSlots[g];
            int st = slotStart[g][chosen];
            int en = slotEnd[g][chosen];

            int paxBefore = gc.requests().stream().mapToInt(BlockRequest::getPassengerDelayMins).sum();
            int frtBefore = gc.requests().stream().mapToInt(BlockRequest::getFreightDelayMins).sum();
            int paxAfter = slotPaxDelay[g][chosen];
            int frtAfter = slotFrtDelay[g][chosen];

            totalPaxBefore += paxBefore;
            totalPaxAfter += paxAfter;

            List<String> depts = gc.requests().stream()
                    .map(r -> r.getDepartment().uiCode())
                    .distinct().toList();
            String groupType = gc.requests().size() >= 3 ? "TRIPLET" : (gc.requests().size() == 2 ? "PAIR" : "SINGLE");
            String bundleId = null;
            if (gc.requests().size() >= 2) {
                bundledGroups++;
                String deptTokens = String.join("-", gc.requests().stream()
                        .map(r -> r.getDepartment().bundleToken()).distinct().toList());
                bundleId = "BUNDLE-" + deptTokens + "-" + (1000 + Math.abs(gc.requests().get(0).getRequestCode().hashCode() % 9000));
            }
            String rationale = switch (groupType) {
                case "TRIPLET" -> "Merged 3-department triplet into shared " + BlockRequestService.formatMinute(st) + "-" + BlockRequestService.formatMinute(en) + " shadow corridor.";
                case "PAIR" -> "Consolidated 2-department pair into single maintenance possession (" + BlockRequestService.formatMinute(st) + "-" + BlockRequestService.formatMinute(en) + ").";
                default -> chosen == 0
                        ? "Scheduled inside requested corridor window with minimal timetable disruption."
                        : "Shifted to night shadow corridor (" + BlockRequestService.formatMinute(st) + "-" + BlockRequestService.formatMinute(en) + ") to protect passenger punctuality.";
            };

            proposals.add(new CpSatBundleProposal(
                    bundleId,
                    groupType,
                    gc.requests().stream().map(BlockRequest::getRequestCode).toList(),
                    depts,
                    gc.requests().stream().map(BlockRequest::getSectionCode).distinct().reduce((a, b) -> a + " + " + b).orElse(""),
                    gc.requests().get(0).getProposedDate().toString(),
                    BlockRequestService.formatMinute(st),
                    BlockRequestService.formatMinute(en),
                    paxBefore,
                    paxAfter,
                    frtBefore,
                    frtAfter,
                    rationale
            ));
        }

        int saved = Math.max(0, totalPaxBefore - totalPaxAfter);
        String msg = String.format("%s solved %d pending demands into %d corridor slots (%d multi-dept bundles), saving %d passenger delay mins.",
                engineName, pending.size(), proposals.size(), bundledGroups, saved);

        return new CpSatSolveResponse(
                engineName, alpha, pending.size(), bundledGroups,
                totalPaxBefore, totalPaxAfter, saved, proposals, msg
        );
    }

    @Transactional
    public CpSatSolveResponse solveAndPublish(AuthenticatedPrincipal principal, double alpha, String zone) {
        CpSatSolveResponse plan = solvePreview(alpha, zone);
        if (plan.proposals().isEmpty()) {
            return plan;
        }
        Instant now = Instant.now();
        for (CpSatBundleProposal p : plan.proposals()) {
            int gStart = BlockRequestService.parseMinute(p.recommendedStartTime());
            int gEnd = BlockRequestService.parseMinute(p.recommendedEndTime());
            int dur = BlockRequestService.computeDuration(gStart, gEnd);
            String collabJson = blockService.writeJson(p.departments());

            for (String code : p.requestCodes()) {
                BlockRequest req = blockService.findByCode(code);
                boolean timeChanged = req.getStartMinute() != gStart || req.getEndMinute() != gEnd;
                req.setGrantedStartMinute(gStart);
                req.setGrantedEndMinute(gEnd);
                req.setStatus(timeChanged ? BlockStatus.MODIFIED_APPROVED : BlockStatus.APPROVED);
                req.setBundleId(p.bundleId());
                req.setCollabDepartmentsJson(collabJson);
                req.setPassengerDelayMins(Math.max(0, p.passengerMinutesAfter() / Math.max(1, p.requestCodes().size())));
                req.setFreightDelayMins(Math.max(0, p.freightMinutesAfter() / Math.max(1, p.requestCodes().size())));
                req.setModificationReason("Published by AI CP-SAT Auto-Planner (" + plan.solverEngine() + ", alpha=" + alpha + "). " + p.rationale());
                req.setUpdatedAt(now);
                requestRepo.save(req);

                notificationRepo.save(new NotificationEvent(
                        req.getDepartment().name(),
                        req.getRequestCode(),
                        "AI_SCHEDULE_PUBLISHED",
                        "AI Master Schedule Published",
                        req.getRequestCode() + " sanctioned for " + p.recommendedStartTime() + "-" + p.recommendedEndTime()
                                + (p.bundleId() != null ? " under " + p.bundleId() : "") + ".",
                        now
                ));
            }
            String ref = p.bundleId() != null ? p.bundleId() : p.requestCodes().get(0);
            ledgerService.append(
                    "BLOCK_APPROVED",
                    ref,
                    String.join("+", p.departments()),
                    principal.displayName(),
                    now,
                    "cpSat=" + plan.solverEngine() + ",window=" + p.recommendedStartTime() + "-" + p.recommendedEndTime()
                            + ",requests=" + String.join(",", p.requestCodes())
            );
        }
        realtimeService.broadcast("SCHEDULE_PUBLISHED", plan.solverEngine());
        return plan;
    }

    /**
     * Merges compatible cross-department pending requests in order: Triplets > Pairs > Singles.
     */
    private List<GroupCandidate> buildCompatibleGroups(List<BlockRequest> pending) {
        List<BlockRequest> remaining = new ArrayList<>(pending);
        List<GroupCandidate> groups = new ArrayList<>();

        // Sort higher urgency first so critical requests anchor their groups
        remaining.sort(Comparator.comparingInt((BlockRequest r) -> switch (r.getUrgency()) {
            case CRITICAL -> 0;
            case PRIORITY -> 1;
            case ROUTINE -> 2;
        }).thenComparing(BlockRequest::getProposedDate));

        boolean[] used = new boolean[remaining.size()];

        // Pass 1: Triplets (ENG + S&T + TRD on same date & zone)
        for (int i = 0; i < remaining.size(); i++) {
            if (used[i]) continue;
            BlockRequest a = remaining.get(i);
            for (int j = i + 1; j < remaining.size(); j++) {
                if (used[j]) continue;
                BlockRequest b = remaining.get(j);
                if (!compatibleForMerge(a, b)) continue;
                for (int k = j + 1; k < remaining.size(); k++) {
                    if (used[k]) continue;
                    BlockRequest c = remaining.get(k);
                    if (compatibleForMerge(a, c) && compatibleForMerge(b, c)) {
                        used[i] = used[j] = used[k] = true;
                        groups.add(new GroupCandidate(List.of(a, b, c)));
                        break;
                    }
                }
                if (used[i]) break;
            }
        }

        // Pass 2: Pairs (2 distinct departments on same date & zone)
        for (int i = 0; i < remaining.size(); i++) {
            if (used[i]) continue;
            BlockRequest a = remaining.get(i);
            for (int j = i + 1; j < remaining.size(); j++) {
                if (used[j]) continue;
                BlockRequest b = remaining.get(j);
                if (compatibleForMerge(a, b)) {
                    used[i] = used[j] = true;
                    groups.add(new GroupCandidate(List.of(a, b)));
                    break;
                }
            }
        }

        // Pass 3: Singles
        for (int i = 0; i < remaining.size(); i++) {
            if (!used[i]) {
                groups.add(new GroupCandidate(List.of(remaining.get(i))));
            }
        }
        return groups;
    }

    private boolean compatibleForMerge(BlockRequest a, BlockRequest b) {
        if (a.getDepartment() == b.getDepartment()) return false;
        if (!a.getProposedDate().equals(b.getProposedDate())) return false;
        return a.getZoneCode().equalsIgnoreCase(b.getZoneCode())
                || a.getSectionCode().equalsIgnoreCase(b.getSectionCode());
    }

    private int[] solveWithOrTools(List<GroupCandidate> groups, int[][] slotStart, int[][] slotEnd, long[][] slotScore) {
        CpModel model = new CpModel();
        int n = groups.size();
        Literal[][] vars = new Literal[n][3];
        for (int g = 0; g < n; g++) {
            for (int s = 0; s < 3; s++) {
                vars[g][s] = model.newBoolVar("x_" + g + "_" + s);
            }
            model.addExactlyOne(vars[g]);
        }

        // Disjunctive check: two single/group allocations on the exact same section & date cannot pick colliding windows
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                if (sharesSectionAndDate(groups.get(i), groups.get(j))) {
                    for (int s1 = 0; s1 < 3; s1++) {
                        for (int s2 = 0; s2 < 3; s2++) {
                            if (BlockRequestService.windowsOverlap(slotStart[i][s1], slotEnd[i][s1], slotStart[j][s2], slotEnd[j][s2])) {
                                model.addBoolOr(new Literal[]{vars[i][s1].not(), vars[j][s2].not()});
                            }
                        }
                    }
                }
            }
        }

        LinearExprBuilder obj = LinearExpr.newBuilder();
        for (int g = 0; g < n; g++) {
            for (int s = 0; s < 3; s++) {
                obj.addTerm(vars[g][s], slotScore[g][s]);
            }
        }
        model.maximize(obj.build());

        CpSolver solver = new CpSolver();
        solver.getParameters().setMaxTimeInSeconds(2.0);
        CpSolverStatus status = solver.solve(model);

        int[] result = new int[n];
        if (status == CpSolverStatus.OPTIMAL || status == CpSolverStatus.FEASIBLE) {
            for (int g = 0; g < n; g++) {
                for (int s = 0; s < 3; s++) {
                    if (solver.booleanValue(vars[g][s])) {
                        result[g] = s;
                        break;
                    }
                }
            }
            return result;
        }
        return solveFallback(groups, slotStart, slotEnd, slotScore);
    }

    private int[] solveFallback(List<GroupCandidate> groups, int[][] slotStart, int[][] slotEnd, long[][] slotScore) {
        int n = groups.size();
        int[] current = new int[n];
        int[] best = new int[n];
        long[] bestObj = {Long.MIN_VALUE};

        backtrack(0, n, groups, slotStart, slotEnd, slotScore, current, 0L, best, bestObj);
        if (bestObj[0] == Long.MIN_VALUE) {
            for (int g = 0; g < n; g++) {
                int bestS = 0;
                for (int s = 1; s < 3; s++) {
                    if (slotScore[g][s] > slotScore[g][bestS]) bestS = s;
                }
                best[g] = bestS;
            }
        }
        return best;
    }

    private void backtrack(int idx, int n, List<GroupCandidate> groups, int[][] slotStart, int[][] slotEnd,
                           long[][] slotScore, int[] current, long accScore, int[] best, long[] bestObj) {
        if (idx == n) {
            if (accScore > bestObj[0]) {
                bestObj[0] = accScore;
                System.arraycopy(current, 0, best, 0, n);
            }
            return;
        }
        for (int s = 0; s < 3; s++) {
            boolean conflict = false;
            for (int prev = 0; prev < idx; prev++) {
                if (sharesSectionAndDate(groups.get(prev), groups.get(idx))
                        && BlockRequestService.windowsOverlap(
                                slotStart[prev][current[prev]], slotEnd[prev][current[prev]],
                                slotStart[idx][s], slotEnd[idx][s])) {
                    conflict = true;
                    break;
                }
            }
            if (!conflict) {
                current[idx] = s;
                backtrack(idx + 1, n, groups, slotStart, slotEnd, slotScore, current, accScore + slotScore[idx][s], best, bestObj);
            }
        }
    }

    private boolean sharesSectionAndDate(GroupCandidate a, GroupCandidate b) {
        LocalDate dA = a.requests().get(0).getProposedDate();
        LocalDate dB = b.requests().get(0).getProposedDate();
        if (!dA.equals(dB)) return false;
        Set<String> secA = new HashSet<>();
        a.requests().forEach(r -> secA.add(r.getSectionCode()));
        return b.requests().stream().anyMatch(r -> secA.contains(r.getSectionCode()));
    }

    private int estimateWindowTrainDelay(GroupCandidate gc, List<TrainSchedule> allTrains, int startMin, int endMin, boolean passenger) {
        int dur = BlockRequestService.computeDuration(startMin, endMin);
        double baseRate = passenger ? 12.0 : 25.0;
        // Night corridor (00:30 - 04:30) incurs ~60% lower passenger timetable interference than daytime peaks
        boolean nightCorridor = startMin >= 30 && endMin <= 270;
        double trafficFactor = nightCorridor ? 0.42 : 1.15;

        Set<String> sections = new HashSet<>();
        gc.requests().forEach(r -> sections.add(r.getSectionCode()));
        long overlappingTrains = allTrains.stream()
                .filter(t -> sections.contains(t.getSectionCode()))
                .filter(t -> passenger ? !t.getCategory().contains("Freight") : t.getCategory().contains("Freight"))
                .filter(t -> BlockRequestService.windowsOverlap(startMin, endMin, t.getDepartureMinute(), t.getArrivalMinute()))
                .count();

        int raw = (int) Math.round(((dur / 60.0) * baseRate * trafficFactor) + overlappingTrains * (passenger ? 3 : 5));
        return Math.max(passenger ? 6 : 12, raw);
    }

    private record GroupCandidate(List<BlockRequest> requests) {}
}
