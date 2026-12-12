package com.railsetu.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "block_requests")
public class BlockRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 48)
    private String requestCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Department department;

    @Column(nullable = false, length = 128)
    private String officerName;

    @Column(nullable = false, length = 128)
    private String officerShortName;

    @Column(nullable = false, length = 64)
    private String officerCode;

    @Column(nullable = false, length = 16)
    private String zoneCode;

    @Column(nullable = false, length = 64)
    private String divisionName;

    @Column(nullable = false, length = 64)
    private String sectionCode;

    @Column(nullable = false, length = 160)
    private String sectionLabel;

    @Column(nullable = false, length = 128)
    private String stationStretch;

    @Column(nullable = false, length = 64)
    private String lineTrack;

    @Column(nullable = false, length = 64)
    private String kmRange;

    @Column(nullable = false, length = 128)
    private String blockType;

    @Column(nullable = false)
    private LocalDate proposedDate;

    @Column(nullable = false)
    private int startMinute;

    @Column(nullable = false)
    private int endMinute;

    private Integer grantedStartMinute;
    private Integer grantedEndMinute;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Urgency urgency;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String machineryJson;

    @Column(length = 32)
    private String defectCode;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String justification;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private BlockStatus status;

    @Column(length = 64)
    private String bundleId;

    @Column(columnDefinition = "TEXT")
    private String collabDepartmentsJson;

    @Column(nullable = false)
    private double mlRiskScore;

    @Column(columnDefinition = "TEXT")
    private String tsrOrder;

    @Column(nullable = false)
    private boolean gsrAuditCompliant;

    @Column(columnDefinition = "TEXT")
    private String modificationReason;

    @Column(nullable = false)
    private int passengerDelayMins;

    @Column(nullable = false)
    private int freightDelayMins;

    @Column(columnDefinition = "TEXT")
    private String safetyChecklistJson;

    @Column(columnDefinition = "TEXT")
    private String fitCertificateRemarks;

    @Column(nullable = false)
    private Instant filedAt;

    @Column(nullable = false)
    private Instant updatedAt;

    public BlockRequest() {}

    public int effectiveStartMinute() {
        return grantedStartMinute != null ? grantedStartMinute : startMinute;
    }

    public int effectiveEndMinute() {
        return grantedEndMinute != null ? grantedEndMinute : endMinute;
    }

    public int requestedDurationMinutes() {
        int d = endMinute - startMinute;
        return d > 0 ? d : d + 1440;
    }

    public int effectiveDurationMinutes() {
        int d = effectiveEndMinute() - effectiveStartMinute();
        return d > 0 ? d : d + 1440;
    }

    // Getters and setters
    public Long getId() { return id; }
    public String getRequestCode() { return requestCode; }
    public void setRequestCode(String requestCode) { this.requestCode = requestCode; }
    public Department getDepartment() { return department; }
    public void setDepartment(Department department) { this.department = department; }
    public String getOfficerName() { return officerName; }
    public void setOfficerName(String officerName) { this.officerName = officerName; }
    public String getOfficerShortName() { return officerShortName; }
    public void setOfficerShortName(String officerShortName) { this.officerShortName = officerShortName; }
    public String getOfficerCode() { return officerCode; }
    public void setOfficerCode(String officerCode) { this.officerCode = officerCode; }
    public String getZoneCode() { return zoneCode; }
    public void setZoneCode(String zoneCode) { this.zoneCode = zoneCode; }
    public String getDivisionName() { return divisionName; }
    public void setDivisionName(String divisionName) { this.divisionName = divisionName; }
    public String getSectionCode() { return sectionCode; }
    public void setSectionCode(String sectionCode) { this.sectionCode = sectionCode; }
    public String getSectionLabel() { return sectionLabel; }
    public void setSectionLabel(String sectionLabel) { this.sectionLabel = sectionLabel; }
    public String getStationStretch() { return stationStretch; }
    public void setStationStretch(String stationStretch) { this.stationStretch = stationStretch; }
    public String getLineTrack() { return lineTrack; }
    public void setLineTrack(String lineTrack) { this.lineTrack = lineTrack; }
    public String getKmRange() { return kmRange; }
    public void setKmRange(String kmRange) { this.kmRange = kmRange; }
    public String getBlockType() { return blockType; }
    public void setBlockType(String blockType) { this.blockType = blockType; }
    public LocalDate getProposedDate() { return proposedDate; }
    public void setProposedDate(LocalDate proposedDate) { this.proposedDate = proposedDate; }
    public int getStartMinute() { return startMinute; }
    public void setStartMinute(int startMinute) { this.startMinute = startMinute; }
    public int getEndMinute() { return endMinute; }
    public void setEndMinute(int endMinute) { this.endMinute = endMinute; }
    public Integer getGrantedStartMinute() { return grantedStartMinute; }
    public void setGrantedStartMinute(Integer grantedStartMinute) { this.grantedStartMinute = grantedStartMinute; }
    public Integer getGrantedEndMinute() { return grantedEndMinute; }
    public void setGrantedEndMinute(Integer grantedEndMinute) { this.grantedEndMinute = grantedEndMinute; }
    public Urgency getUrgency() { return urgency; }
    public void setUrgency(Urgency urgency) { this.urgency = urgency; }
    public String getMachineryJson() { return machineryJson; }
    public void setMachineryJson(String machineryJson) { this.machineryJson = machineryJson; }
    public String getDefectCode() { return defectCode; }
    public void setDefectCode(String defectCode) { this.defectCode = defectCode; }
    public String getJustification() { return justification; }
    public void setJustification(String justification) { this.justification = justification; }
    public BlockStatus getStatus() { return status; }
    public void setStatus(BlockStatus status) { this.status = status; }
    public String getBundleId() { return bundleId; }
    public void setBundleId(String bundleId) { this.bundleId = bundleId; }
    public String getCollabDepartmentsJson() { return collabDepartmentsJson; }
    public void setCollabDepartmentsJson(String collabDepartmentsJson) { this.collabDepartmentsJson = collabDepartmentsJson; }
    public double getMlRiskScore() { return mlRiskScore; }
    public void setMlRiskScore(double mlRiskScore) { this.mlRiskScore = mlRiskScore; }
    public String getTsrOrder() { return tsrOrder; }
    public void setTsrOrder(String tsrOrder) { this.tsrOrder = tsrOrder; }
    public boolean isGsrAuditCompliant() { return gsrAuditCompliant; }
    public void setGsrAuditCompliant(boolean gsrAuditCompliant) { this.gsrAuditCompliant = gsrAuditCompliant; }
    public String getModificationReason() { return modificationReason; }
    public void setModificationReason(String modificationReason) { this.modificationReason = modificationReason; }
    public int getPassengerDelayMins() { return passengerDelayMins; }
    public void setPassengerDelayMins(int passengerDelayMins) { this.passengerDelayMins = passengerDelayMins; }
    public int getFreightDelayMins() { return freightDelayMins; }
    public void setFreightDelayMins(int freightDelayMins) { this.freightDelayMins = freightDelayMins; }
    public String getSafetyChecklistJson() { return safetyChecklistJson; }
    public void setSafetyChecklistJson(String safetyChecklistJson) { this.safetyChecklistJson = safetyChecklistJson; }
    public String getFitCertificateRemarks() { return fitCertificateRemarks; }
    public void setFitCertificateRemarks(String fitCertificateRemarks) { this.fitCertificateRemarks = fitCertificateRemarks; }
    public Instant getFiledAt() { return filedAt; }
    public void setFiledAt(Instant filedAt) { this.filedAt = filedAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
