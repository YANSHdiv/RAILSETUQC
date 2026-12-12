package com.railsetu.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "notifications")
public class NotificationEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 16)
    private String targetRole; // ALL, CTL, ENG, ST, TRD

    @Column(length = 48)
    private String requestCode;

    @Column(nullable = false, length = 64)
    private String eventType;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    @Column(nullable = false)
    private boolean readFlag;

    @Column(nullable = false)
    private Instant createdAt;

    public NotificationEvent() {}

    public NotificationEvent(String targetRole, String requestCode, String eventType, String title, String message, Instant createdAt) {
        this.targetRole = targetRole;
        this.requestCode = requestCode;
        this.eventType = eventType;
        this.title = title;
        this.message = message;
        this.readFlag = false;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public String getTargetRole() { return targetRole; }
    public String getRequestCode() { return requestCode; }
    public String getEventType() { return eventType; }
    public String getTitle() { return title; }
    public String getMessage() { return message; }
    public boolean isReadFlag() { return readFlag; }
    public void setReadFlag(boolean readFlag) { this.readFlag = readFlag; }
    public Instant getCreatedAt() { return createdAt; }
}
