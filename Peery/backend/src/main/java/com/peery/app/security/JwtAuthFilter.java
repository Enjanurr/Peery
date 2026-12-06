package com.peery.app.security;

import com.peery.app.repository.UserRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Reads "Authorization: Bearer <jwt>", validates signature/expiry and confirms the
 * token's uid, email, and role still match the live user record before populating
 * the SecurityContext. Uses a short-lived UserAuthCache to avoid repeating the same
 * user query on every request.
 */
public class JwtAuthFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthFilter.class);
    private static final String PREFIX = "Bearer ";

    private final JwtTokenProvider tokenProvider;
    private final UserRepository userRepository;
    private final UserAuthCache userAuthCache;

    public JwtAuthFilter(JwtTokenProvider tokenProvider, UserRepository userRepository) {
        this(tokenProvider, userRepository, new UserAuthCache());
    }

    public JwtAuthFilter(JwtTokenProvider tokenProvider,
                         UserRepository userRepository,
                         UserAuthCache userAuthCache) {
        this.tokenProvider = tokenProvider;
        this.userRepository = userRepository;
        this.userAuthCache = userAuthCache;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");

        if (header != null && header.startsWith(PREFIX)
                && SecurityContextHolder.getContext().getAuthentication() == null) {
            try {
                Claims claims = tokenProvider.parse(header.substring(PREFIX.length()));
                Long userId = tokenProvider.extractUserId(claims);
                String email = claims.getSubject();
                String role = claims.get("role", String.class);

                if (userId != null && email != null && role != null) {
                    userAuthCache.getOrLoad(userId, () -> userRepository.findById(userId))
                            .filter(user -> user.email().equals(email)
                                    && user.role().name().equals(role))
                            .ifPresent(user -> {
                                var authentication = new UsernamePasswordAuthenticationToken(
                                        user.email(),
                                        null,
                                        List.of(new SimpleGrantedAuthority("ROLE_" + user.role().name())));
                                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                                SecurityContextHolder.getContext().setAuthentication(authentication);
                            });
                }
            } catch (JwtException | IllegalArgumentException ex) {
                log.debug("Rejected JWT: {}", ex.getMessage());
            }
        }

        filterChain.doFilter(request, response);
    }
}
