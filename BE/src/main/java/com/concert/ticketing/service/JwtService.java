package com.concert.ticketing.service;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.concert.ticketing.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;

@Service
@RequiredArgsConstructor
public class JwtService {

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    @Value("${app.jwt.access-token-expiration:900}")
    private long accessTokenExpiration;

    public static final org.springframework.security.oauth2.jose.jws.MacAlgorithm JWT_ALGORITHM = MacAlgorithm.HS256;

    private SecretKey getSecretKey() {
        byte[] keyBytes = Base64.getDecoder().decode(jwtSecret);
        return new SecretKeySpec(keyBytes, JWT_ALGORITHM.getName());
    }

    public JwtEncoder jwtEncoder() {
        return new NimbusJwtEncoder(new ImmutableSecret<>(getSecretKey()));
    }

    public JwtDecoder jwtDecoder() {
        return NimbusJwtDecoder.withSecretKey(getSecretKey())
                .macAlgorithm(JWT_ALGORITHM)
                .build();
    }

    public String generateAccessToken(User user) {
        Instant now = Instant.now();
        Instant expiresAt = now.plus(accessTokenExpiration, ChronoUnit.SECONDS);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuedAt(now)
                .expiresAt(expiresAt)
                .subject(user.getEmail())
                .claim("userId", user.getId())
                .claim("scope", user.getRole() == null ? "ROLE_USER" : user.getRole())
                .build();
        JwsHeader header = JwsHeader.with(JWT_ALGORITHM).build();
        return jwtEncoder().encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    public Instant getAccessTokenExpiresAt() {
        return Instant.now().plus(accessTokenExpiration, ChronoUnit.SECONDS);
    }
}
