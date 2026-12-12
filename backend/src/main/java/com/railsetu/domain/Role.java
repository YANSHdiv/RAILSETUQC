package com.railsetu.domain;

public enum Role {
    ENG,
    ST,
    TRD,
    CTL;

    public String displayLabel() {
        return switch (this) {
            case ENG -> "ENG";
            case ST -> "S&T";
            case TRD -> "TRD";
            case CTL -> "CTL";
        };
    }

    public Department toDepartment() {
        return switch (this) {
            case ENG -> Department.ENG;
            case ST -> Department.ST;
            case TRD -> Department.TRD;
            case CTL -> null;
        };
    }
}
