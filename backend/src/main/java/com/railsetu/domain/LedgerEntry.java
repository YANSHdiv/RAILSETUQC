package com.railsetu.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "ledger_entries")
public class LedgerEntry {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private long sequenceNo;

    @Column(nullable = false, length = 48)
    private String eventType; // GENESIS, BLOCK_REQUEST, BLOCK_APPROVED, CREATION, REJECTION, EMERGENCY_SIGN_OFF, APPROVAL

    @Column(nullable = false, length = 48)
    private String blockId;

    @Column(nullable = false, length = 24)
    private String department;

    @Column(nullable = false, length = 128)
    private String officerName;

    @Column(nullable = false)
    private Instant eventTimestamp;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String canonicalPayload;

    @Column(nullable = false, length = 64)
    private String payloadHash;

    @Column(nullable = false, length = 64)
    private String previousHash;

    public LedgerEntry() {}

    public LedgerEntry(long sequenceNo, String eventType, String blockId, String department,
                       String officerName, Instant eventTimestamp, String canonicalPayload,
                       String payloadHash, String previousHash) {
        this.sequenceNo = sequenceNo;
        this.eventType = eventType;
        this.blockId = blockId;
        this.department = department;
        this.officerName = officerName;
        this.eventTimestamp = eventTimestamp;
        this.canonicalPayload = canonicalPayload;
        this.payloadHash = payloadHash;
        this.previousHash = previousHash;
    }

    public Long getId() { return id; }
    public long getSequenceNo() { return sequenceNo; }
    public String getEventType() { return eventType; }
    public String getBlockId() { return blockId; }
    public String getDepartment() { return department; }
    public String getOfficerName() { return officerName; }
    public Instant getEventTimestamp() { return eventTimestamp; }
    public String getCanonicalPayload() { return canonicalPayload; }
    public String getPayloadHash() { return payloadHash; }
    public String getPreviousHash() { return previousHash; }
}
