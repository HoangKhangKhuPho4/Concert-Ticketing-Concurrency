package com.concert.ticketing.service;

import com.concert.ticketing.dto.ChangePasswordRequest;
import com.concert.ticketing.dto.ForgotPasswordRequest;
import com.concert.ticketing.dto.ResetPasswordRequest;
import com.concert.ticketing.entity.User;
import com.concert.ticketing.repository.RefreshTokenRepository;
import com.concert.ticketing.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Duration;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServicePasswordTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private AuthenticationManager authenticationManager;
    @Mock
    private JwtService jwtService;
    @Mock
    private StringRedisTemplate redisTemplate;
    @Mock
    private ValueOperations<String, String> valueOperations;

    @InjectMocks
    private AuthService authService;

    @Test
    void changePasswordUpdatesHashAndRevokesRefreshTokens() {
        User user = User.builder().id(1L).email("user@ticketflow.local").password("old-hash").role("ROLE_USER").build();
        when(userRepository.findByEmail("user@ticketflow.local")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("oldPass123", "old-hash")).thenReturn(true);
        when(passwordEncoder.matches("newPass456", "old-hash")).thenReturn(false);
        when(passwordEncoder.encode("newPass456")).thenReturn("new-hash");

        authService.changePassword("user@ticketflow.local", new ChangePasswordRequest("oldPass123", "newPass456"));

        assertEquals("new-hash", user.getPassword());
        verify(userRepository).save(user);
        verify(refreshTokenRepository).deleteByUser(user);
    }

    @Test
    void changePasswordRejectsWrongOldPassword() {
        User user = User.builder().id(1L).email("user@ticketflow.local").password("old-hash").role("ROLE_USER").build();
        when(userRepository.findByEmail("user@ticketflow.local")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrongPass", "old-hash")).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () ->
                authService.changePassword("user@ticketflow.local", new ChangePasswordRequest("wrongPass", "newPass456")));
    }

    @Test
    void forgotPasswordStoresOtpInRedisAndExposesTokenInDevMode() {
        ReflectionTestUtils.setField(authService, "exposeResetToken", true);
        User user = User.builder().id(1L).email("user@ticketflow.local").password("hash").role("ROLE_USER").build();
        when(userRepository.findByEmail("user@ticketflow.local")).thenReturn(Optional.of(user));
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.increment(anyString(), eq(1L))).thenReturn(1L);

        Map<String, Object> result = authService.forgotPassword(new ForgotPasswordRequest("User@TicketFlow.local"));

        assertNotNull(result.get("resetToken"));
        assertEquals(6, result.get("resetToken").toString().length());
        verify(valueOperations).set(eq("auth:pwd-reset:user@ticketflow.local"), anyString(), eq(Duration.ofMinutes(15)));
    }

    @Test
    void forgotPasswordEmailNotFoundReturnsGenericMessageWithoutToken() {
        ReflectionTestUtils.setField(authService, "exposeResetToken", true);
        when(userRepository.findByEmail("notfound@ticketflow.local")).thenReturn(Optional.empty());
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.increment(anyString(), eq(1L))).thenReturn(1L);

        Map<String, Object> result = authService.forgotPassword(new ForgotPasswordRequest("notfound@ticketflow.local"));

        assertNotNull(result.get("message"));
        assertNull(result.get("resetToken"));
        verify(userRepository, never()).save(any());
    }

    @Test
    void forgotPasswordRateLimitExceeded() {
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.increment(eq("auth:pwd-reset-limit:user@ticketflow.local"), eq(1L))).thenReturn(4L);

        Map<String, Object> result = authService.forgotPassword(new ForgotPasswordRequest("user@ticketflow.local"));

        assertNotNull(result.get("message"));
        assertNull(result.get("resetToken"));
        verify(userRepository, never()).findByEmail(anyString());
    }

    @Test
    void resetPasswordVerifiesOtpUpdatesPasswordAndDeletesKey() {
        User user = User.builder().id(1L).email("user@ticketflow.local").password("old-hash").role("ROLE_USER").build();
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get("auth:pwd-reset:user@ticketflow.local")).thenReturn("123456");
        when(userRepository.findByEmail("user@ticketflow.local")).thenReturn(Optional.of(user));
        when(passwordEncoder.encode("newPass789")).thenReturn("new-hash");

        authService.resetPassword(new ResetPasswordRequest("user@ticketflow.local", "123456", "newPass789"));

        assertEquals("new-hash", user.getPassword());
        verify(userRepository).save(user);
        verify(redisTemplate).delete("auth:pwd-reset:user@ticketflow.local");
        verify(refreshTokenRepository).deleteByUser(user);
    }

    @Test
    void resetPasswordWrongOtpThrowsException() {
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get("auth:pwd-reset:user@ticketflow.local")).thenReturn("123456");

        assertThrows(IllegalArgumentException.class, () ->
                authService.resetPassword(new ResetPasswordRequest("user@ticketflow.local", "654321", "newPass789")));
        verify(userRepository, never()).save(any());
    }

    @Test
    void resetPasswordMissingOrExpiredOtpThrowsException() {
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get("auth:pwd-reset:user@ticketflow.local")).thenReturn(null);

        assertThrows(IllegalArgumentException.class, () ->
                authService.resetPassword(new ResetPasswordRequest("user@ticketflow.local", "123456", "newPass789")));
        verify(userRepository, never()).save(any());
    }
}
