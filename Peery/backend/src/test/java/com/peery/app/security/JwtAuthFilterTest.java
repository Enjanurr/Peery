package com.peery.app.security;

import com.peery.app.entity.RoleEntity;
import com.peery.app.entity.UserEntity;
import com.peery.app.repository.UserRepository;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class JwtAuthFilterTest {

    private static final String SECRET = "unit-test-secret-unit-test-secret-1234";

    private JwtTokenProvider tokenProvider;
    private UserRepository userRepository;
    private UserAuthCache userAuthCache;
    private JwtAuthFilter filter;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.clearContext();
        tokenProvider = new JwtTokenProvider(SECRET, 60);
        userRepository = mock(UserRepository.class);
        userAuthCache = new UserAuthCache();
        filter = new JwtAuthFilter(tokenProvider, userRepository, userAuthCache);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void authenticatesWhenUidEmailAndRoleMatchLiveUser() throws Exception {
        UserEntity user = userWithId(10L, "alice@school.edu", RoleEntity.INSTRUCTOR);
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));

        String token = tokenProvider.generateToken(10L, "alice@school.edu", RoleEntity.INSTRUCTOR);
        runFilter(token);

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        assertNotNull(auth);
        assertEquals("alice@school.edu", auth.getName());
        assertEquals("ROLE_INSTRUCTOR", auth.getAuthorities().iterator().next().getAuthority());
    }

    @Test
    void rejectsStaleTokenAfterEmailChangeOrEmailRecycling() throws Exception {
        // User 10 changed email from old@school.edu to new@school.edu (even if another user later took old@school.edu)
        UserEntity renamed = userWithId(10L, "new@school.edu", RoleEntity.INSTRUCTOR);
        when(userRepository.findById(10L)).thenReturn(Optional.of(renamed));

        String staleToken = tokenProvider.generateToken(10L, "old@school.edu", RoleEntity.INSTRUCTOR);
        runFilter(staleToken);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void rejectsTokenWhenRoleNoLongerMatches() throws Exception {
        UserEntity user = userWithId(10L, "alice@school.edu", RoleEntity.STUDENT);
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));

        String token = tokenProvider.generateToken(10L, "alice@school.edu", RoleEntity.INSTRUCTOR);
        runFilter(token);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void rejectsTokenWhenUserNoLongerExists() throws Exception {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        String token = tokenProvider.generateToken(99L, "ghost@school.edu", RoleEntity.STUDENT);
        runFilter(token);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void rejectsLegacyTokenMissingUidClaim() throws Exception {
        Instant now = Instant.now();
        String legacy = Jwts.builder()
                .subject("alice@school.edu")
                .claim("role", "INSTRUCTOR")
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(30, ChronoUnit.MINUTES)))
                .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8)))
                .compact();

        runFilter(legacy);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void cachesUserLookupAcrossRequestsAndRespectsEviction() throws Exception {
        UserEntity user = userWithId(10L, "alice@school.edu", RoleEntity.INSTRUCTOR);
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));

        String token = tokenProvider.generateToken(10L, "alice@school.edu", RoleEntity.INSTRUCTOR);
        runFilter(token);
        SecurityContextHolder.clearContext();
        runFilter(token);

        verify(userRepository, times(1)).findById(10L);

        // Simulate an email change followed by immediate cache eviction
        UserEntity renamed = userWithId(10L, "alice.new@school.edu", RoleEntity.INSTRUCTOR);
        when(userRepository.findById(10L)).thenReturn(Optional.of(renamed));
        userAuthCache.evict(10L);
        SecurityContextHolder.clearContext();
        runFilter(token);

        verify(userRepository, times(2)).findById(10L);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    private void runFilter(String token) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + token);
        filter.doFilter(request, new MockHttpServletResponse(), new MockFilterChain());
    }

    private static UserEntity userWithId(Long id, String email, RoleEntity role) {
        UserEntity user = new UserEntity(email, "hash", "Alice", role);
        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }
}
