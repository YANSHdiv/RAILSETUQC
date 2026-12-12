package com.railsetu.web;

import com.railsetu.domain.BlockStatus;
import com.railsetu.domain.Department;
import com.railsetu.domain.Urgency;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public final class Dto {
    private Dto() {}

    public record LoginRequest(@NotBlank String username, @NotBlank String password) {}

    public record UserInfo(
            String username,
            String role,
            String department,
            String displayName,
            String designation,
            String officerCode,
            String defaultZone
    ) {}

    public record LoginResponse(String token, UserInfo user) {}

    public record CreateBlockRequest(
            String defectCode,
            @NotBlank String zoneCode,
            @NotBlank String sectionCode,
            String customSectionLabel,
            String stationStretch,
            String lineTrack,
            String kmRange,
            @NotBlank String blockType,
            @NotBlank String proposedDate,
            @NotBlank String startTime,
            @NotBlank String endTime,
            @NotNull Urgency urgency,
            List<String> machinery,
            @NotBlank String justification
    ) {}

    public record ModifyBlockRequest(
            @NotBlank String startTime,
            @NotBlank String endTime,
            String tsrOrder,
            @NotBlank String modificationReason
    ) {}

    public record RejectBlockRequest(String reason) {}

    public record UpdateTsrRequest(@NotBlank String tsrOrder, Integer speedLimitKmph) {}

    public record SafetyCheckoutRequest(
            boolean lineCleared,
            boolean toolsRemoved,
            boolean powerRestored,
            @NotBlank String remarks
    ) {}

    public record ConflictDetail(
            boolean hasConflict,
            String type,
            String message,
            String conflictingRequestCode,
            String tip
    ) {}

    public record BlockRequestDto(
            Long id,
            String requestCode,
            String department,
            String officerName,
            String officerShortName,
            String officerCode,
            String zoneCode,
            String divisionName,
            String sectionCode,
            String sectionLabel,
            String stationStretch,
            String lineTrack,
            String kmRange,
            String blockType,
            String proposedDate,
            String startTime,
            String endTime,
            int startMinute,
            int endMinute,
            int requestedDurationMins,
            String grantedStartTime,
            String grantedEndTime,
            Integer grantedStartMinute,
            Integer grantedEndMinute,
            int effectiveDurationMins,
            String urgency,
            String urgencyLabel,
            String priorityLabel,
            List<String> machinery,
            String defectCode,
            String justification,
            String status,
            String statusLabel,
            String bundleId,
            List<String> collabDepartments,
            double mlRiskScore,
            String mlRiskTier,
            String tsrOrder,
            boolean gsrAuditCompliant,
            String modificationReason,
            int passengerDelayMins,
            int freightDelayMins,
            String fitCertificateRemarks,
            ConflictDetail conflict,
            String filedAt,
            String updatedAt
    ) {}

    public record CpSatSolveRequest(double alpha, String zone) {}

    public record CpSatBundleProposal(
            String bundleId,
            String groupType, // TRIPLET, PAIR, SINGLE
            List<String> requestCodes,
            List<String> departments,
            String sectionCode,
            String proposedDate,
            String recommendedStartTime,
            String recommendedEndTime,
            int passengerMinutesBefore,
            int passengerMinutesAfter,
            int freightMinutesBefore,
            int freightMinutesAfter,
            String rationale
    ) {}

    public record CpSatSolveResponse(
            String solverEngine,
            double alpha,
            int candidateCount,
            int bundledGroupCount,
            int estimatedPassengerMinutesBefore,
            int estimatedPassengerMinutesAfter,
            int passengerMinutesSaved,
            List<CpSatBundleProposal> proposals,
            String summaryMessage
    ) {}

    public record AffectedTrainRow(
            String trainNumber,
            String trainName,
            String category,
            String route,
            String scheduledTime,
            String delayRegulation,
            String operationalMitigation
    ) {}

    public record TrainImpactResponse(
            String requestCode,
            String sectionCode,
            String sectionLabel,
            String lineType,
            int totalTracks,
            int maxHourlyCapacity,
            String criticality,
            int lineCapacityUtilizationPct,
            int dailyScheduledTrains,
            int affectedCount,
            String safetyMarginEnvelope,
            int passengerDelayMins,
            int freightDelayMins,
            List<AffectedTrainRow> affectedTrains
    ) {}

    public record MetricComparison(
            String label,
            double beforeValue,
            double afterValue,
            String unit,
            double improvementPct,
            String subtitle
    ) {}

    public record DailySavingsPoint(String dayLabel, double hoursSaved, double cumulativeHours) {}

    public record LineMapCorridorStatus(
            String code,
            String zoneCode,
            String label,
            String startStation,
            String endStation,
            int kmStart,
            int kmEnd,
            String criticality,
            int activeBlocks,
            int pendingBlocks,
            int conflictBlocks,
            int defectCount,
            double maxDefectRisk,
            List<String> requestCodes
    ) {}

    public record ExecutiveAnalyticsResponse(
            String zone,
            MetricComparison assetAvailability,
            MetricComparison shadowBlockUtilization,
            MetricComparison cascadingDelayReduction,
            MetricComparison monthlyTrackHoursSaved,
            double monthToDateHoursSaved,
            String bundledWorkloadSummary,
            String delayExposureSummary,
            String capacityRecoveredSummary,
            List<DailySavingsPoint> savingsTrend,
            List<LineMapCorridorStatus> lineMapCorridors,
            int totalBlocks,
            int pendingCount,
            int approvedCount,
            int criticalCount,
            int conflictCount
    ) {}

    public record ChatRequest(@NotBlank String message, String zone) {}

    public record ChatResponse(String reply, String mode, String timestamp) {}
}
