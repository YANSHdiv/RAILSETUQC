package com.railsetu.config;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.railsetu.domain.AppUser;
import com.railsetu.domain.Role;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

@Service
public class JwtService {
    private static final Base64.Encoder B64_ENC = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64_DEC = Base64.getUrlDecoder();

    private final byte[] secretBytes;
    private final long expirationSeconds;
    private final ObjectMapper objectMapper;

    public JwtService(
            @Value("${railsetu.jwt.secret}") String secret,
            @Value("${railsetu.jwt.expiration-hours:24}") long expirationHours,
            ObjectMapper objectMapper) {
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
        this.expirationSeconds = expirationHours * 3600L;
        this.objectMapper = objectMapper;
    }

    public String createToken(AppUser user) {
        try {
            String header = B64_ENC.encodeToString("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));
            long now = Instant.now().getEpochSecond();
            Map<String, Object> claims = new LinkedHashMap<>();
            claims.put("sub", user.getUsername());
            claims.put("role", user.getRole().name());
            claims.put("displayName", user.getDisplayName());
            claims.put("designation", user.getDesignation());
            claims.put("officerCode", user.getOfficerCode());
            claims.put("iat", now);
            claims.put("exp", now + expirationSeconds);
            String payload = B64_ENC.encodeToString(objectMapper.writeValueAsBytes(claims));
            String signingInput = header + "." + payload;
            String signature = sign(signingInput);
            return signingInput + "." + signature;
        } catch (Exception e) {
            throw new IllegalStateException("Failed to sign JWT", e);
        }
    }

    public Optional<AuthenticatedPrincipal> parseToken(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) {
                return Optional.empty();
            }
            String expectedSig = sign(parts[0] + "." + parts[1]);
            if (!MessageDigest.isEqual(expectedSig.getBytes(StandardCharsets.UTF_8), parts[2].getBytes(StandardCharsets.UTF_8))) {
                return Optional.empty();
            }
            byte[] payloadBytes = B64_DEC.decode(parts[1]);
            Map<String, Object> claims = objectMapper.readValue(payloadBytes, new TypeReference<>() {});
            long exp = ((Number) claims.get("exp")).longValue();
            if (Instant.now().getEpochSecond() > exp) {
                return Optional.empty();
            }
            return Optional.of(new AuthenticatedPrincipal(
                    String.valueOf(claims.get("sub")),
                    Role.valueOf(String.valueOf(claims.get("role"))),
                    String.valueOf(claims.get("displayName")),
                    String.valueOf(claims.get("designation")),
                    String.valueOf(claims.get("officerCode"))
            ));
        } catch (Exception e) {
            return Optional.empty();
        }
    }

    private String sign(String input) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
        return B64_ENC.encodeToString(mac.doFinal(input.getBytes(StandardCharsets.UTF_8)));
    }

    public record AuthenticatedPrincipal(
            String username,
            Role role,
            String displayName,
            String designation,
            String officerCode
    ) {}
}
