package com.railsetu.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "train_schedules")
public class TrainSchedule {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 16)
    private String trainNumber;

    @Column(nullable = false, length = 128)
    private String trainName;

    @Column(nullable = false, length = 32)
    private String category; // Passenger, Express / Rajdhani, Freight rake

    @Column(nullable = false, length = 32)
    private String sectionCode;

    @Column(nullable = false, length = 16)
    private String zoneCode;

    @Column(nullable = false, length = 32)
    private String originStation;

    @Column(nullable = false, length = 32)
    private String destStation;

    @Column(nullable = false)
    private int startStationIdx; // 0..14 on Marey 15-station Y-axis

    @Column(nullable = false)
    private int endStationIdx;   // 0..14

    @Column(nullable = false)
    private int departureMinute; // 0..1439

    @Column(nullable = false)
    private int arrivalMinute;   // 1..1440

    public TrainSchedule() {}

    public TrainSchedule(String trainNumber, String trainName, String category, String sectionCode,
                         String zoneCode, String originStation, String destStation,
                         int startStationIdx, int endStationIdx, int departureMinute, int arrivalMinute) {
        this.trainNumber = trainNumber;
        this.trainName = trainName;
        this.category = category;
        this.sectionCode = sectionCode;
        this.zoneCode = zoneCode;
        this.originStation = originStation;
        this.destStation = destStation;
        this.startStationIdx = startStationIdx;
        this.endStationIdx = endStationIdx;
        this.departureMinute = departureMinute;
        this.arrivalMinute = arrivalMinute;
    }

    public Long getId() { return id; }
    public String getTrainNumber() { return trainNumber; }
    public String getTrainName() { return trainName; }
    public String getCategory() { return category; }
    public String getSectionCode() { return sectionCode; }
    public String getZoneCode() { return zoneCode; }
    public String getOriginStation() { return originStation; }
    public String getDestStation() { return destStation; }
    public int getStartStationIdx() { return startStationIdx; }
    public int getEndStationIdx() { return endStationIdx; }
    public int getDepartureMinute() { return departureMinute; }
    public int getArrivalMinute() { return arrivalMinute; }
}
