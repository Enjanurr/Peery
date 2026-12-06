package com.peery.app.security;

import com.peery.app.entity.RoleEntity;
import com.peery.app.entity.UserEntity;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

/**
 * Short-lived in-memory cache of active user identities so authenticated requests
 * do not repeat the same user lookup against a remote database on every call.
 * Evicted immediately on profile/email/password updates.
 */
@Component
public class UserAuthCache {

    public record CachedUser(Long id, String email, String fullName, RoleEntity role, Instant expiresAt) {
        boolean isExpired(Instant now) {
            return now.isAfter(expiresAt);
        }
    }

    private static final Duration DEFAULT_TTL = Duration.ofSeconds(60);
    private static final int MAX_ENTRIES = 2000;

    private final Duration ttl;
    private final ConcurrentHashMap<Long, CachedUser> byId = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, CachedUser> byEmail = new ConcurrentHashMap<>();

    public UserAuthCache() {
        this(DEFAULT_TTL);
    }

    public UserAuthCache(Duration ttl) {
        this.ttl = ttl;
    }

    public Optional<CachedUser> getOrLoad(Long userId, Supplier<Optional<UserEntity>> loader) {
        if (userId == null) {
            return Optional.empty();
        }
        Instant now = Instant.now();
        CachedUser cached = byId.get(userId);
        if (cached != null && !cached.isExpired(now)) {
            return Optional.of(cached);
        }

        Optional<UserEntity> loaded = loader.get();
        if (loaded.isEmpty()) {
            evict(userId);
            return Optional.empty();
        }

        UserEntity user = loaded.get();
        CachedUser entry = new CachedUser(
                user.getId(), user.getEmail(), user.getFullName(), user.getRole(), now.plus(ttl));
        put(entry);
        return Optional.of(entry);
    }

    public Optional<Long> findIdByEmail(String email) {
        if (email == null) {
            return Optional.empty();
        }
        CachedUser cached = byEmail.get(email);
        if (cached == null) {
            return Optional.empty();
        }
        if (cached.isExpired(Instant.now())) {
            evict(cached.id());
            return Optional.empty();
        }
        return Optional.of(cached.id());
    }

    public void evict(Long userId) {
        if (userId == null) {
            return;
        }
        CachedUser removed = byId.remove(userId);
        if (removed != null) {
            byEmail.remove(removed.email(), removed);
        }
    }

    public void clear() {
        byId.clear();
        byEmail.clear();
    }

    private void put(CachedUser entry) {
        if (byId.size() >= MAX_ENTRIES) {
            Instant now = Instant.now();
            for (Map.Entry<Long, CachedUser> e : byId.entrySet()) {
                if (e.getValue().isExpired(now)) {
                    evict(e.getKey());
                }
            }
            if (byId.size() >= MAX_ENTRIES) {
                clear();
            }
        }
        CachedUser previous = byId.put(entry.id(), entry);
        if (previous != null && !previous.email().equals(entry.email())) {
            byEmail.remove(previous.email(), previous);
        }
        byEmail.put(entry.email(), entry);
    }
}
