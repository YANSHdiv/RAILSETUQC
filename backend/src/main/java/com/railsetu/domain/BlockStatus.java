package com.railsetu.domain;

public enum BlockStatus {
    PENDING("Pending"),
    APPROVED("Approved"),
    MODIFIED_APPROVED("Modified"),
    REJECTED("Rejected"),
    CLOSED("Closed");

    private final String label;

    BlockStatus(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }

    public boolean isActiveOnCorridor() {
        return this == PENDING || this == APPROVED || this == MODIFIED_APPROVED;
    }

    public boolean isSanctioned() {
        return this == APPROVED || this == MODIFIED_APPROVED;
    }
}
