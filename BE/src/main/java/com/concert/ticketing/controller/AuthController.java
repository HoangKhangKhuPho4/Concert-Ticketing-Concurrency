package com.concert.ticketing.controller;

import com.concert.ticketing.dto.AuthResponse;
import com.concert.ticketing.dto.ChangePasswordRequest;
import com.concert.ticketing.dto.ForgotPasswordRequest;
import com.concert.ticketing.dto.LoginRequest;
import com.concert.ticketing.dto.RegisterRequest;
import com.concert.ticketing.dto.ResetPasswordRequest;
import com.concert.ticketing.dto.UpdateProfileRequest;
import com.concert.ticketing.dto.UserResponse;
import com.concert.ticketing.entity.User;
import com.concert.ticketing.repository.UserRepository;
import com.concert.ticketing.service.AuthService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;

    @Value("${app.jwt.refresh-token-expiration-days:7}")
    private long refreshTokenExpirationDays;

    @PostMapping("/auth/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletResponse httpResponse) {
        AuthResponse response = authService.register(request);
        setRefreshCookie(httpResponse, response.refreshToken());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/auth/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse httpResponse) {
        AuthResponse response = authService.login(request);
        setRefreshCookie(httpResponse, response.refreshToken());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/auth/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @CookieValue(name = "refresh_token", required = false) String refreshToken,
            HttpServletResponse httpResponse) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new IllegalArgumentException("Refresh token is missing");
        }
        AuthResponse response = authService.refresh(refreshToken);
        setRefreshCookie(httpResponse, response.refreshToken());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/auth/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = "refresh_token", required = false) String refreshToken,
            HttpServletResponse httpResponse) {
        authService.logout(refreshToken);
        httpResponse.setHeader("Set-Cookie", buildCookie("", 0).toString());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/auth/forgot-password")
    public ResponseEntity<Map<String, Object>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request) {
        return ResponseEntity.ok(authService.forgotPassword(request));
    }

    @PostMapping("/auth/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ResponseEntity.ok(Map.of("message", "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại."));
    }

    @PutMapping("/users/me/password")
    public ResponseEntity<Map<String, String>> changePassword(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ChangePasswordRequest request,
            HttpServletResponse httpResponse) {
        authService.changePassword(jwt.getSubject(), request);
        httpResponse.setHeader("Set-Cookie", buildCookie("", 0).toString());
        return ResponseEntity.ok(Map.of("message", "Đổi mật khẩu thành công. Vui lòng đăng nhập lại."));
    }

    @GetMapping("/users/me")
    public ResponseEntity<UserResponse> getAccount(@AuthenticationPrincipal Jwt jwt) {
        String email = jwt.getSubject();
        User user = authService.getByEmail(email);
        return ResponseEntity.ok(authService.toResponse(user));
    }

    @PutMapping("/users/me")
    public ResponseEntity<UserResponse> updateAccount(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody UpdateProfileRequest request) {
        User user = authService.getByEmail(jwt.getSubject());
        user.setName(request.name().trim());
        user.setPhoneCountryCode(request.phoneCountryCode());
        user.setPhoneNumber(blankToNull(request.phoneNumber()));
        user.setDateOfBirth(request.dateOfBirth());
        user.setGender(request.gender() == null ? null : request.gender().toLowerCase(Locale.ROOT));
        user.setAvatarUrl(blankToNull(request.avatarUrl()));
        userRepository.save(user);
        return ResponseEntity.ok(authService.toResponse(user));
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private void setRefreshCookie(HttpServletResponse response, String refreshToken) {
        if (refreshToken == null) {
            return;
        }
        response.setHeader("Set-Cookie", buildCookie(refreshToken,
                refreshTokenExpirationDays * 24 * 60 * 60).toString());
    }

    private ResponseCookie buildCookie(String value, long maxAge) {
        return ResponseCookie.from("refresh_token", value)
                .httpOnly(true)
                .secure(false)
                .path("/")
                .maxAge(maxAge)
                .sameSite("Lax")
                .build();
    }
}
