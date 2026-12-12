package com.railsetu.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "defects")
public class DefectRecord {
    @Id
    @Column(length = 32)
    private String defectCode;

    @Column(nullable = false, length = 16)
    private String sourceSystem; // TMS, SMMS, TDMS

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Department department;

    @Column(nullable = false, length = 32)
    private String sectionCode;

    @Column(nullable = false, length = 16)
    private String zoneCode;

    @Column(nullable = false)
    private int severity; // 1..3

    @Column(nullable = false)
    private double riskScore;

    @Column(nullable = false)
    private int overdueDays;

    @Column(nullable = false, length = 256)
    private String title;

    @Column(nullable = false, length = 512)
    private String description;

    public DefectRecord() {}

    public DefectRecord(String defectCode, String sourceSystem, Department department, String sectionCode,
                        String zoneCode, int severity, double riskScore, int overdueDays,
                        String title, String description) {
        this.defectCode = defectCode;
        this.sourceSystem = sourceSystem;
        this.department = department;
        this.sectionCode = sectionCode;
        this.zoneCode = zoneCode;
        this.severity = severity;
        this.riskScore = riskScore;
        this.overdueDays = overdueDays;
        this.title = title;
        this.description = description;
    }

    public String getDefectCode() { return defectCode; }
    public String getSourceSystem() { return sourceSystem; }
    public Department getDepartment() { return department; }
    public String getSectionCode() { return sectionCode; }
    public String getZoneCode() { return zoneCode; }
    public int getSeverity() { return severity; }
    public double getRiskScore() { return riskScore; }
    public int getOverdueDays() { return overdueDays; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
}
