package com.railsetu.domain;

public enum Department {
    ENG("ENG", "Engineering / P-Way", "ENGINEERING"),
    ST("S&T", "S&T / Signalling", "ST"),
    TRD("TRD", "TRD / 25kV OHE", "TRD");

    private final String uiCode;
    private final String label;
    private final String bundleToken;

    Department(String uiCode, String label, String bundleToken) {
        this.uiCode = uiCode;
        this.label = label;
        this.bundleToken = bundleToken;
    }

    public String uiCode() {
        return uiCode;
    }

    public String label() {
        return label;
    }

    public String bundleToken() {
        return bundleToken;
    }

    public static Department fromAny(String value) {
        if (value == null) {
            throw new IllegalArgumentException("Department is required");
        }
        String norm = value.trim().toUpperCase();
        return switch (norm) {
            case "ENG", "ENGINEERING" -> ENG;
            case "ST", "S&T", "SNT" -> ST;
            case "TRD" -> TRD;
            default -> throw new IllegalArgumentException("Unknown department: " + value);
        };
    }
}
