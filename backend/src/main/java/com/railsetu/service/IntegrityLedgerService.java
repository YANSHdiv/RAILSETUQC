package com.railsetu.service;

import com.railsetu.domain.LedgerEntry;
import com.railsetu.repository.LedgerEntryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.List;

@Service
public class IntegrityLedgerService {
    public static final String GENESIS_PREV_HASH = "0".repeat(64);
    private final LedgerEntryRepository ledgerRepo;

    public IntegrityLedgerService(LedgerEntryRepository ledgerRepo) {
        this.ledgerRepo = ledgerRepo;
    }

    @Transactional
    public synchronized LedgerEntry append(String eventType, String blockId, String department,
                                           String officerName, Instant timestamp, String canonicalPayload) {
        LedgerEntry latest = ledgerRepo.findTopByOrderBySequenceNoDesc().orElse(null);
        long nextSeq = latest == null ? 1L : latest.getSequenceNo() + 1L;
        String prevHash = latest == null ? GENESIS_PREV_HASH : latest.getPayloadHash();
        // Truncate to millis so DB round-trips across H2/Postgres match hash string formatting identically
        Instant ts = (timestamp == null ? Instant.now() : timestamp).truncatedTo(ChronoUnit.MILLIS);
        String payload = canonicalPayload == null ? "" : canonicalPayload;
        String hash = computeHash(nextSeq, eventType, blockId, department, officerName, ts, payload, prevHash);
        LedgerEntry entry = new LedgerEntry(nextSeq, eventType, blockId, department, officerName, ts, payload, hash, prevHash);
        return ledgerRepo.save(entry);
    }

    public List<LedgerEntry> findAll() {
        return ledgerRepo.findAllByOrderBySequenceNoAsc();
    }

    public ChainVerificationResult verifyChain() {
        List<LedgerEntry> entries = ledgerRepo.findAllByOrderBySequenceNoAsc();
        if (entries.isEmpty()) {
            return new ChainVerificationResult(true, 0, null, "Ledger is empty.");
        }
        String expectedPrev = GENESIS_PREV_HASH;
        for (int i = 0; i < entries.size(); i++) {
            LedgerEntry e = entries.get(i);
            long expectedSeq = i + 1L;
            if (e.getSequenceNo() != expectedSeq || !expectedPrev.equals(e.getPreviousHash())) {
                return new ChainVerificationResult(false, entries.size(), e.getSequenceNo(),
                        "Ledger integrity check failed at sequence " + e.getSequenceNo() + ".");
            }
            Instant ts = e.getEventTimestamp().truncatedTo(ChronoUnit.MILLIS);
            String recomputed = computeHash(e.getSequenceNo(), e.getEventType(), e.getBlockId(),
                    e.getDepartment(), e.getOfficerName(), ts, e.getCanonicalPayload(), e.getPreviousHash());
            if (!recomputed.equals(e.getPayloadHash())) {
                return new ChainVerificationResult(false, entries.size(), e.getSequenceNo(),
                        "Hash mismatch detected at sequence " + e.getSequenceNo() + ".");
            }
            expectedPrev = e.getPayloadHash();
        }
        return new ChainVerificationResult(true, entries.size(), null,
                "All " + entries.size() + " cryptographic ledger blocks verified intact.");
    }

    public static String computeHash(long sequenceNo, String eventType, String blockId, String department,
                                     String officerName, Instant ts, String payload, String previousHash) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            String raw = sequenceNo + "|" + eventType + "|" + blockId + "|" + department + "|"
                    + officerName + "|" + ts.toString() + "|" + payload + "|" + previousHash;
            return HexFormat.of().formatHex(md.digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    public record ChainVerificationResult(boolean valid, int totalEntries, Long brokenAtSequence, String message) {}
}
