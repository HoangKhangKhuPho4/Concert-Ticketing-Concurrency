package com.concert.ticketing.service;

import com.concert.ticketing.dto.*;
import com.concert.ticketing.entity.RefreshToken;
import com.concert.ticketing.entity.User;
import com.concert.ticketing.repository.RefreshTokenRepository;
import com.concert.ticketing.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private static final String PASSWORD_RESET_PREFIX = "auth:pwd-reset:";
    private static final String PASSWORD_RESET_RATE_LIMIT_PREFIX = "auth:pwd-reset-limit:";
    private static final Duration PASSWORD_RESET_TTL = Duration.ofMinutes(15);
    private static final int MAX_RESET_ATTEMPTS = 3;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final StringRedisTemplate redisTemplate;
    private final JavaMailSender mailSender;

    @Value("${app.jwt.refresh-token-expiration-days:7}")
    private long refreshTokenExpirationDays;

    @Value("${app.auth.expose-reset-token:true}")
    private boolean exposeResetToken;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        if (userRepository.findByEmail(normalizedEmail).isPresent()) {
            throw new IllegalStateException("Email already exists");
        }
        User user = User.builder()
                .name(request.name())
                .email(normalizedEmail)
                .password(passwordEncoder.encode(request.password()))
                .role("ROLE_USER")
                .build();
        userRepository.save(user);
        return issueTokens(user);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password()));
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new UsernameNotFoundException("Email or password is incorrect"));
        return issueTokens(user);
    }

    @Transactional
    public AuthResponse refresh(String refreshToken) {
        // Sử dụng Pessimistic Lock để ngăn chặn tranh chấp giữa nhiều Virtual Threads
        RefreshToken stored = refreshTokenRepository.findByTokenWithLock(refreshToken)
                .orElseThrow(() -> new IllegalArgumentException("Invalid refresh token"));
        if (stored.getExpiresAt().isBefore(Instant.now())) {
            refreshTokenRepository.delete(stored);
            throw new IllegalArgumentException("Refresh token expired");
        }
        refreshTokenRepository.delete(stored);
        refreshTokenRepository.flush();
        return issueTokens(stored.getUser());
    }

    @Transactional
    public void logout(String refreshToken) {
        if (refreshToken != null && !refreshToken.isBlank()) {
            refreshTokenRepository.deleteByToken(refreshToken);
        }
    }

    @Transactional
    public void changePassword(String authenticatedEmail, ChangePasswordRequest request) {
        User user = getByEmail(authenticatedEmail);
        if (!passwordEncoder.matches(request.oldPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Mật khẩu hiện tại không chính xác");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Mật khẩu mới phải khác mật khẩu hiện tại");
        }
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        userRepository.flush();
        refreshTokenRepository.deleteByUser(user);
        refreshTokenRepository.flush();
        log.info("Password changed and refresh tokens revoked for user {}", user.getEmail());
    }

    public Map<String, Object> forgotPassword(ForgotPasswordRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        String rateLimitKey = PASSWORD_RESET_RATE_LIMIT_PREFIX + normalizedEmail;
        try {
            Long count = redisTemplate.opsForValue().increment(rateLimitKey, 1);
            if (count != null && count == 1) {
                redisTemplate.expire(rateLimitKey, PASSWORD_RESET_TTL);
            }
            if (count != null && count > MAX_RESET_ATTEMPTS) {
                log.warn("Password reset rate limit exceeded for {}", normalizedEmail);
                Map<String, Object> response = new LinkedHashMap<>();
                response.put("message", "Nếu email tồn tại trong hệ thống, mã xác thực đặt lại mật khẩu đã được gửi qua email.");
                response.put("expiresInMinutes", PASSWORD_RESET_TTL.toMinutes());
                return response;
            }
        } catch (Exception e) {
            log.error("Failed to check rate limit for {}: {}", normalizedEmail, e.getMessage());
        }

        Optional<User> optionalUser = userRepository.findByEmail(normalizedEmail);
        String generatedToken = null;
        if (optionalUser.isPresent()) {
            generatedToken = generateResetOtp();
            String redisKey = PASSWORD_RESET_PREFIX + normalizedEmail;
            redisTemplate.opsForValue().set(redisKey, generatedToken, PASSWORD_RESET_TTL);
            log.info("Password reset token generated for {} (expires in 15m): {}",
                    normalizedEmail, exposeResetToken ? generatedToken : "***");
            try {
                SimpleMailMessage message = new SimpleMailMessage();
                message.setTo(normalizedEmail);
                message.setSubject("TicketFlow - Mã xác thực đặt lại mật khẩu");
                message.setText("Mã xác thực (OTP) đặt lại mật khẩu của bạn là: " + generatedToken + "\nMã có hiệu lực trong vòng 15 phút.");
                mailSender.send(message);
                log.info("Password reset email sent successfully to {}", normalizedEmail);
            } catch (Exception e) {
                log.error("Failed to send password reset email to {}: {}", normalizedEmail, e.getMessage());
            }
        }
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Nếu email tồn tại trong hệ thống, mã xác thực đặt lại mật khẩu đã được gửi qua email.");
        response.put("expiresInMinutes", PASSWORD_RESET_TTL.toMinutes());
        if (exposeResetToken && generatedToken != null) {
            response.put("resetToken", generatedToken);
        }
        return response;
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        String redisKey = PASSWORD_RESET_PREFIX + normalizedEmail;
        String storedToken = redisTemplate.opsForValue().get(redisKey);
        String providedToken = request.token().trim();
        if (storedToken == null || !MessageDigest.isEqual(
                storedToken.getBytes(StandardCharsets.UTF_8),
                providedToken.getBytes(StandardCharsets.UTF_8))) {
            throw new IllegalArgumentException("Mã xác thực không hợp lệ hoặc đã hết hạn");
        }
        User user = getByEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        userRepository.flush();
        redisTemplate.delete(redisKey);
        refreshTokenRepository.deleteByUser(user);
        refreshTokenRepository.flush();
        log.info("Password reset successfully for user {}", normalizedEmail);
    }

    private String normalizeEmail(String email) {
        if (email == null) {
            return "";
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String generateResetOtp() {
        int code = SECURE_RANDOM.nextInt(1_000_000);
        String digits = Integer.toString(code);
        return "0".repeat(6 - digits.length()) + digits;
    }

    private AuthResponse issueTokens(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = generateSecureToken();
        refreshTokenRepository.save(RefreshToken.builder()
                .token(refreshToken)
                .user(user)
                .createdAt(Instant.now())
                .expiresAt(Instant.now().plus(refreshTokenExpirationDays, ChronoUnit.DAYS))
                .build());
        return new AuthResponse(accessToken, jwtService.getAccessTokenExpiresAt(),
                toResponse(user), refreshToken);
    }

    public String generateSecureToken() {
        byte[] bytes = new byte[64];
        new SecureRandom().nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhoneCountryCode(),
                user.getPhoneNumber(),
                user.getDateOfBirth(),
                user.getGender(),
                user.getRole(),
                user.getAvatarUrl());
    }

    public User getByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }
}
