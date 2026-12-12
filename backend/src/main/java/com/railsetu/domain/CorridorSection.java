package com.railsetu.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "corridor_sections")
public class CorridorSection {
    @Id
    @Column(length = 32)
    private String code;

    @Column(nullable = false, length = 16)
    private String zoneCode;

    @Column(nullable = false, length = 128)
    private String zoneName;

    @Column(nullable = false, length = 128)
    private String division;

    @Column(nullable = false, length = 128)
    private String label;

    @Column(nullable = false, length = 64)
    private String startStation;

    @Column(nullable = false, length = 64)
    private String endStation;

    @Column(nullable = false)
    private int kmStart;

    @Column(nullable = false)
    private int kmEnd;

    @Column(nullable = false, length = 64)
    private String lineType;

    @Column(nullable = false)
    private int totalTracks;

    @Column(nullable = false)
    private int maxHourlyCapacity;

    @Column(nullable = false, length = 32)
    private String criticality;

    public CorridorSection() {}

    public CorridorSection(String code, String zoneCode, String zoneName, String division, String label,
                           String startStation, String endStation, int kmStart, int kmEnd,
                           String lineType, int totalTracks, int maxHourlyCapacity, String criticality) {
        this.code = code;
        this.zoneCode = zoneCode;
        this.zoneName = zoneName;
        this.division = division;
        this.label = label;
        this.startStation = startStation;
        this.endStation = endStation;
        this.kmStart = kmStart;
        this.kmEnd = kmEnd;
        this.lineType = lineType;
        this.totalTracks = totalTracks;
        this.maxHourlyCapacity = maxHourlyCapacity;
        this.criticality = criticality;
    }

    public String getCode() { return code; }
    public String getZoneCode() { return zoneCode; }
    public String getZoneName() { return zoneName; }
    public String getDivision() { return division; }
    public String getLabel() { return label; }
    public String getStartStation() { return startStation; }
    public String getEndStation() { return endStation; }
    public int getKmStart() { return kmStart; }
    public int getKmEnd() { return kmEnd; }
    public String getLineType() { return lineType; }
    public int getTotalTracks() { return totalTracks; }
    public int getMaxHourlyCapacity() { return maxHourlyCapacity; }
    public String getCriticality() { return criticality; }
}
