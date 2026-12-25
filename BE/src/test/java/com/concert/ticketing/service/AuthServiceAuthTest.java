package com.concert.ticketing.service;

import com.concert.ticketing.dto.AuthResponse;
import com.concert.ticketing.dto.LoginRequest;
import com.concert.ticketing.dto.RegisterRequest;
import com.concert.ticketing.entity.RefreshToken;
import com.concert.ticketing.entity.User;
import com.concert.ticketing.repository.RefreshTokenRepository;
import com.concert.ticketing.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceAuthTest {

    @Mock private UserRepository userRepository;
    @Mock private RefreshTokenRepository refreshTokenRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private AuthenticationManager authenticationManager;
    @Mock private JwtService jwtService;

    @InjectMocks private AuthService authService;

    @Test
    void registerSuccess() {
        RegisterRequest req = new RegisterRequest("User", "test@ticketflow.local", "pass1234");
        when(userRepository.findByEmail("test@ticketflow.local")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("pass1234")).thenReturn("hash");
        when(jwtService.generateAccessToken(any(User.class))).thenReturn("acc-token");
        when(jwtService.getAccessTokenExpiresAt()).thenReturn(Instant.now().plusSeconds(900));

        AuthResponse res = authService.register(req);
        assertNotNull(res);
        assertEquals("acc-token", res.accessToken());
        verify(userRepository).save(any(User.class));
        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    void registerEmailExists() {
        RegisterRequest req = new RegisterRequest("User", "test@ticketflow.local", "pass1234");
        when(userRepository.findByEmail("test@ticketflow.local")).thenReturn(Optional.of(new User()));
        assertThrows(IllegalStateException.class, () -> authService.register(req));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void loginSuccess() {
        LoginRequest req = new LoginRequest("test@ticketflow.local", "pass1234");
        User user = User.builder().id(1L).email("test@ticketflow.local").password("hash").role("ROLE_USER").build();
        when(userRepository.findByEmail("test@ticketflow.local")).thenReturn(Optional.of(user));
        when(jwtService.generateAccessToken(user)).thenReturn("acc-token");
        when(jwtService.getAccessTokenExpiresAt()).thenReturn(Instant.now().plusSeconds(900));

        AuthResponse res = authService.login(req);
        assertNotNull(res);
        assertEquals("acc-token", res.accessToken());
        verify(authenticationManager).authenticate(any(UsernamePasswordAuthenticationToken.class));
        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    void loginBadCredentials() {
        LoginRequest req = new LoginRequest("test@ticketflow.local", "wrong");
        when(authenticationManager.authenticate(any())).thenThrow(new BadCredentialsException("Bad"));
        assertThrows(BadCredentialsException.class, () -> authService.login(req));
    }

    @Test
    void refreshSuccess() {
        User user = User.builder().id(1L).email("test@ticketflow.local").role("ROLE_USER").build();
        RefreshToken stored = RefreshToken.builder().token("ref-token").user(user).expiresAt(Instant.now().plus(1, ChronoUnit.DAYS)).build();
        when(refreshTokenRepository.findByToken("ref-token")).thenReturn(Optional.of(stored));
        when(jwtService.generateAccessToken(user)).thenReturn("new-acc");
        when(jwtService.getAccessTokenExpiresAt()).thenReturn(Instant.now().plusSeconds(900));

        AuthResponse res = authService.refresh("ref-token");
        assertNotNull(res);
        assertEquals("new-acc", res.accessToken());
        verify(refreshTokenRepository).delete(stored);
        verify(refreshTokenRepository).flush();
        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    void refreshInvalidToken() {
        when(refreshTokenRepository.findByToken("bad")).thenReturn(Optional.empty());
        assertThrows(IllegalArgumentException.class, () -> authService.refresh("bad"));
    }

    @Test
    void refreshExpiredToken() {
        RefreshToken stored = RefreshToken.builder().token("exp-token").expiresAt(Instant.now().minus(1, ChronoUnit.DAYS)).build();
        when(refreshTokenRepository.findByToken("exp-token")).thenReturn(Optional.of(stored));
        assertThrows(IllegalArgumentException.class, () -> authService.refresh("exp-token"));
        verify(refreshTokenRepository).delete(stored);
    }

    @Test
    void logoutValid() {
        authService.logout("token-1");
        verify(refreshTokenRepository).deleteByToken("token-1");
    }

    @Test
    void logoutBlankOrNull() {
        authService.logout(null);
        authService.logout("   ");
        verify(refreshTokenRepository, never()).deleteByToken(anyString());
    }
}
