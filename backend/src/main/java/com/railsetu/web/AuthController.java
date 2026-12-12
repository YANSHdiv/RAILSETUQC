package com.railsetu.web;

import com.railsetu.config.JwtService;
import com.railsetu.config.JwtService.AuthenticatedPrincipal;
import com.railsetu.domain.AppUser;
import com.railsetu.repository.AppUserRepository;
import com.railsetu.web.Dto.LoginRequest;
import com.railsetu.web.Dto.LoginResponse;
import com.railsetu.web.Dto.UserInfo;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AppUserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(AppUserRepository userRepo, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest body) {
        AppUser user = userRepo.findByUsernameIgnoreCase(body.username().trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid User ID or Passcode."));
        if (!passwordEncoder.matches(body.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid User ID or Passcode.");
        }
        String token = jwtService.createToken(user);
        return new LoginResponse(token, toUserInfo(user));
    }

    @GetMapping("/me")
    public UserInfo me(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not authenticated.");
        }
        AppUser user = userRepo.findByUsernameIgnoreCase(principal.username())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
        return toUserInfo(user);
    }

    private UserInfo toUserInfo(AppUser u) {
        return new UserInfo(
                u.getUsername(),
                u.getRole().name(),
                u.getRole().displayLabel(),
                u.getDisplayName(),
                u.getDesignation(),
                u.getOfficerCode(),
                u.getDefaultZone()
        );
    }
}
