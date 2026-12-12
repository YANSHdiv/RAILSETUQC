package com.railsetu.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "app_users")
public class AppUser {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 64)
    private String username;

    @Column(nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Role role;

    @Column(nullable = false, length = 128)
    private String displayName;

    @Column(nullable = false, length = 128)
    private String designation;

    @Column(nullable = false, length = 64)
    private String officerCode;

    @Column(nullable = false, length = 16)
    private String defaultZone;

    public AppUser() {}

    public AppUser(String username, String passwordHash, Role role, String displayName, String designation, String officerCode, String defaultZone) {
        this.username = username;
        this.passwordHash = passwordHash;
        this.role = role;
        this.displayName = displayName;
        this.designation = designation;
        this.officerCode = officerCode;
        this.defaultZone = defaultZone;
    }

    public Long getId() { return id; }
    public String getUsername() { return username; }
    public String getPasswordHash() { return passwordHash; }
    public Role getRole() { return role; }
    public String getDisplayName() { return displayName; }
    public String getDesignation() { return designation; }
    public String getOfficerCode() { return officerCode; }
    public String getDefaultZone() { return defaultZone; }
}
