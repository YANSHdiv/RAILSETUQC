package com.railsetu.service;

import com.railsetu.domain.*;
import com.railsetu.repository.*;
import com.railsetu.web.Dto.*;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class ExecutiveAnalyticsService {
    private final BlockRequestRepository requestRepo;
    private final CorridorSectionRepository sectionRepo;
    private final DefectRecordRepository defectRepo;
    private final BlockRequestService blockService;

    public ExecutiveAnalyticsService(
            BlockRequestRepository requestRepo,
            CorridorSectionRepository sectionRepo,
            DefectRecordRepository defectRepo,
            BlockRequestService blockService) {
        this.requestRepo = requestRepo;
        this.sectionRepo = sectionRepo;
        this.defectRepo = defectRepo;
        this.blockService = blockService;
    }

    public ExecutiveAnalyticsResponse compute(String zone) {
        String activeZone = (zone == null || zone.isBlank()) ? "ALL" : zone.toUpperCase();
        List<BlockRequest> all = requestRepo.findAllByOrderByFiledAtDesc();
        List<BlockRequest> scoped = all.stream()
                .filter(r -> "ALL".equals(activeZone) || activeZone.equalsIgnoreCase(r.getZoneCode()))
                .toList();

        int pending = 0;
        int approved = 0;
        int critical = 0;
        int conflicts = 0;
        int bundledCount = 0;
        double manualDelayTotal = 0.0;
        double optimizedDelayTotal = 0.0;
        double hoursSaved = 0.0;

        Set<String> seenBundles = new HashSet<>();
        for (BlockRequest r : scoped) {
            if (r.getStatus() == BlockStatus.PENDING) pending++;
            if (r.getStatus().isSanctioned()) approved++;
            if (r.getUrgency() == Urgency.CRITICAL || r.getUrgency() == Urgency.PRIORITY) critical++;
            if (blockService.evaluateConflict(r, all).hasConflict()) conflicts++;

            double durHours = r.effectiveDurationMinutes() / 60.0;
            double baselineDetention = r.getPassengerDelayMins() + r.getFreightDelayMins();
            manualDelayTotal += baselineDetention;

            if (r.getBundleId() != null && !r.getBundleId().isBlank()) {
                bundledCount++;
                if (seenBundles.add(r.getBundleId())) {
                    // Shadow slot consolidation recovers parallel corridor duration
                    hoursSaved += durHours;
                } else {
                    optimizedDelayTotal -= baselineDetention * 0.65;
                }
            }
            if (r.getStatus().isSanctioned() && r.effectiveStartMinute() >= 60 && r.effectiveEndMinute() <= 270) {
                optimizedDelayTotal += baselineDetention * 0.15;
            } else if (r.getStatus() != BlockStatus.REJECTED && r.getStatus() != BlockStatus.CLOSED) {
                optimizedDelayTotal += baselineDetention;
            }
        }
        optimizedDelayTotal = Math.max(0.0, optimizedDelayTotal);

        double baseAvailability = "ALL".equals(activeZone) ? 89.7 : 91.6;
        double afterAvailability = Math.min(99.5, round1(baseAvailability + (hoursSaved * 0.45)));
        double availImprove = round1(afterAvailability - baseAvailability);

        double shadowPct = scoped.isEmpty() ? 0.0 : round1((bundledCount * 100.0) / Math.max(1, scoped.size()));
        double manualCascade = round1(manualDelayTotal > 0 ? manualDelayTotal : 355.0);
        double afterCascade = scoped.isEmpty() ? 0.0 : round1((optimizedDelayTotal * 100.0) / Math.max(1.0, manualCascade));
        double delayImprovement = manualCascade <= 0 ? 0.0 : round1(((manualCascade - optimizedDelayTotal) * 100.0) / manualCascade);
        double monthlySaved = round1(hoursSaved * 4.0);

        List<CorridorSection> sections = "ALL".equals(activeZone)
                ? sectionRepo.findAllByOrderByZoneCodeAscKmStartAsc()
                : sectionRepo.findByZoneCodeOrderByKmStartAsc(activeZone);
        List<DefectRecord> defects = defectRepo.findAllByOrderByDefectCodeAsc();

        Map<String, List<BlockRequest>> reqsBySection = new HashMap<>();
        for (BlockRequest r : all) {
            reqsBySection.computeIfAbsent(r.getSectionCode(), k -> new ArrayList<>()).add(r);
        }
        Map<String, List<DefectRecord>> defectsBySection = new HashMap<>();
        for (DefectRecord d : defects) {
            defectsBySection.computeIfAbsent(d.getSectionCode(), k -> new ArrayList<>()).add(d);
        }

        List<LineMapCorridorStatus> mapCorridors = new ArrayList<>();
        for (CorridorSection s : sections) {
            List<BlockRequest> secReqs = reqsBySection.getOrDefault(s.getCode(), List.of());
            int secActive = (int) secReqs.stream().filter(r -> r.getStatus().isSanctioned()).count();
            int secPending = (int) secReqs.stream().filter(r -> r.getStatus() == BlockStatus.PENDING).count();
            int secConflict = (int) secReqs.stream().filter(r -> blockService.evaluateConflict(r, all).hasConflict()).count();
            List<DefectRecord> secDefs = defectsBySection.getOrDefault(s.getCode(), List.of());
            double maxRisk = secDefs.stream().mapToDouble(DefectRecord::getRiskScore).max().orElse(0.0);
            mapCorridors.add(new LineMapCorridorStatus(
                    s.getCode(),
                    s.getZoneCode(),
                    s.getLabel(),
                    s.getStartStation(),
                    s.getEndStation(),
                    s.getKmStart(),
                    s.getKmEnd(),
                    s.getCriticality(),
                    secActive,
                    secPending,
                    secConflict,
                    secDefs.size(),
                    round1(maxRisk),
                    secReqs.stream().map(BlockRequest::getRequestCode).toList()
            ));
        }

        List<DailySavingsPoint> trend = buildTrend(hoursSaved);

        return new ExecutiveAnalyticsResponse(
                activeZone,
                new MetricComparison("Asset Availability Index", baseAvailability, afterAvailability, "%", availImprove, "Corridor track uptime"),
                new MetricComparison("Shadow Block Utilization", 0.0, shadowPct, "%", shadowPct, bundledCount + " bundled slots"),
                new MetricComparison("Cascading Delay Reduction", manualCascade, round1(optimizedDelayTotal), "%", Math.max(0.0, delayImprovement),
                        Math.round(manualCascade) + " to " + Math.round(optimizedDelayTotal) + " detention minutes"),
                new MetricComparison("Monthly Track Hours Saved", 0.0, monthlySaved, "h", monthlySaved > 0 ? 100.0 : 0.0, "Recovered maintenance hours"),
                round1(hoursSaved),
                bundledCount + " of " + scoped.size() + " demands coordinated",
                Math.round(optimizedDelayTotal) + " min projected detention",
                round1(hoursSaved) + " hrs recovered per cycle",
                trend,
                mapCorridors,
                scoped.size(),
                pending,
                approved,
                critical,
                conflicts
        );
    }

    private List<DailySavingsPoint> buildTrend(double currentHoursSaved) {
        List<DailySavingsPoint> pts = new ArrayList<>();
        double cum = 0.0;
        double dailyAvg = Math.max(0.4, currentHoursSaved / 6.0);
        for (int day = 1; day <= 30; day += 5) {
            double inc = round1(dailyAvg * (0.8 + (day % 3) * 0.25));
            cum = round1(cum + inc);
            pts.add(new DailySavingsPoint("D" + day, inc, cum));
        }
        return pts;
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
