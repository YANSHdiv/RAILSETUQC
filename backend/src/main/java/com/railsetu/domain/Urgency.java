package com.railsetu.domain;

public enum Urgency {
    ROUTINE("Routine", "ROUTINE PLANNED", 31.6),
    PRIORITY("Priority", "URGENT", 58.2),
    CRITICAL("Critical Emergency", "SAFETY CRITICAL", 71.5);

    private final String label;
    private final String memoLabel;
    private final double baseRisk;

    Urgency(String label, String memoLabel, double baseRisk) {
        this.label = label;
        this.memoLabel = memoLabel;
        this.baseRisk = baseRisk;
    }

    public String label() {
        return label;
    }

    public String memoLabel() {
        return memoLabel;
    }

    public double baseRisk() {
        return baseRisk;
    }
}
