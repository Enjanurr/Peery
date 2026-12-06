package com.peery.app.service;

import com.peery.app.dto.CreateEvaluationRequest;
import com.peery.app.dto.LoginRequest;
import com.peery.app.dto.ProjectRequest;
import com.peery.app.dto.ProjectResponse;
import com.peery.app.dto.RegisterRequest;
import com.peery.app.dto.ReopenProjectRequest;
import com.peery.app.dto.ScoreInput;
import com.peery.app.dto.UpdateEvaluationRequest;
import com.peery.app.dto.UpdateProfileRequest;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import com.peery.app.entity.ProjectEntity;
import com.peery.app.entity.RoleEntity;
import com.peery.app.entity.UserEntity;
import com.peery.app.exception.ApiError;
import com.peery.app.exception.ApiException;
import com.peery.app.exception.GlobalExceptionHandler;
import com.peery.app.repository.GradeOverrideRepository;
import com.peery.app.repository.GradingReportRepository;
import com.peery.app.repository.PasswordResetTokenRepository;
import com.peery.app.repository.ProjectRepository;
import com.peery.app.repository.TeamMemberRepository;
import com.peery.app.repository.TeamRepository;
import com.peery.app.repository.UserAccountRepository;
import com.peery.app.repository.UserProfileRepository;
import com.peery.app.repository.UserRepository;
import com.peery.app.security.JwtTokenProvider;
import com.peery.app.security.UserAuthCache;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.mock.http.MockHttpInputMessage;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.HttpMediaTypeNotSupportedException;

import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class BackendSecurityAndDomainTest {

    private static final Instant NOW = Instant.parse("2026-04-10T12:00:00Z");
    private static final Clock FIXED_CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);

    // ------------------------------------------------------------------ M-2

    @Test
    void gradeOverrideRepositoryExposesNoDeleteMethods() {
        List<String> methodNames = Arrays.stream(GradeOverrideRepository.class.getMethods())
                .map(Method::getName)
                .toList();

        assertFalse(methodNames.stream().anyMatch(name -> name.startsWith("delete")));
    }

    // ------------------------------------------------------------------ M-3 / Minor #1

    @Test
    void userServiceReturns401WhenUserNoLongerExists() {
        UserRepository userRepo = mock(UserRepository.class);
        when(userRepo.findByEmail("missing@school.edu")).thenReturn(Optional.empty());
        UserService userService = new UserService(userRepo);

        ApiException ex = assertThrows(ApiException.class,
                () -> userService.getByEmail("missing@school.edu"));
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
        assertEquals("UNAUTHENTICATED", ex.getCode());
    }

    @Test
    void listStudentsRejectsMissingCallerWith401() {
        UserRepository userRepo = mock(UserRepository.class);
        when(userRepo.findByEmail("stale@school.edu")).thenReturn(Optional.empty());
        ProjectService service = new ProjectService(
                mock(ProjectRepository.class),
                mock(TeamRepository.class),
                mock(TeamMemberRepository.class),
                userRepo,
                mock(GradeOverrideRepository.class),
                mock(GradingReportRepository.class),
                new EvaluationWindowPolicy(FIXED_CLOCK),
                new UserAuthCache());

        ApiException ex = assertThrows(ApiException.class,
                () -> service.listStudents("stale@school.edu"));
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
        assertEquals("UNAUTHENTICATED", ex.getCode());
    }

    // ------------------------------------------------------------------ M-4

    @Test
    void evaluationRequestsRejectNullScoreElements() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            Validator validator = factory.getValidator();
            List<ScoreInput> withNull = java.util.Collections.singletonList(null);

            assertFalse(validator.validate(new CreateEvaluationRequest(1L, 2L, withNull, null)).isEmpty());
            assertFalse(validator.validate(new UpdateEvaluationRequest(withNull, null, 0L)).isEmpty());
        }
    }

    @Test
    void cleanReasonCountsUnicodeCodePointsNotUtf16CodeUnits() {
        // 5 emojis = 10 UTF-16 chars, but only 5 Unicode code points (would fail Postgres char_length >= 10)
        String fiveEmojis = "\uD83D\uDE00".repeat(5);
        assertEquals(10, fiveEmojis.length());

        ApiException tooShort = assertThrows(ApiException.class, () -> GradeService.cleanReason(fiveEmojis));
        assertEquals(HttpStatus.BAD_REQUEST, tooShort.getStatus());
        assertEquals("REASON_TOO_SHORT", tooShort.getCode());

        // 10 emojis = 10 Unicode code points -> valid
        String tenEmojis = "\uD83D\uDE00".repeat(10);
        assertEquals(tenEmojis, GradeService.cleanReason("  " + tenEmojis + "  "));

        // 1001 code points -> rejected cleanly
        String tooLong = "a".repeat(1001);
        ApiException ex = assertThrows(ApiException.class, () -> GradeService.cleanReason(tooLong));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertEquals("REASON_TOO_LONG", ex.getCode());
    }

    @Test
    void globalExceptionHandlerMaps415ConflictAndGenericMalformedBody() {
        GlobalExceptionHandler handler = new GlobalExceptionHandler();

        ResponseEntity<ApiError> unsupported = handler.handleUnsupportedMediaType(
                new HttpMediaTypeNotSupportedException(MediaType.TEXT_PLAIN, List.of(MediaType.APPLICATION_JSON)));
        assertEquals(HttpStatus.UNSUPPORTED_MEDIA_TYPE, unsupported.getStatusCode());
        assertEquals("UNSUPPORTED_MEDIA_TYPE", unsupported.getBody().code());

        ResponseEntity<ApiError> conflict = handler.handleDataIntegrity(
                new DataIntegrityViolationException("duplicate key value violates unique constraint"));
        assertEquals(HttpStatus.CONFLICT, conflict.getStatusCode());
        assertEquals("DATA_CONFLICT", conflict.getBody().code());

        ResponseEntity<ApiError> malformed = handler.handleUnreadable(
                new HttpMessageNotReadableException("bad json", new MockHttpInputMessage(new byte[0])));
        assertEquals(HttpStatus.BAD_REQUEST, malformed.getStatusCode());
        assertEquals("MALFORMED_REQUEST", malformed.getBody().code());
        assertFalse(malformed.getBody().message().contains("STUDENT"));
    }

    // ------------------------------------------------------------------ M-5

    @Test
    void authServiceRejectsBlankInviteCodeAtStartup() {
        assertThrows(IllegalStateException.class, () -> new AuthService(
                mock(UserRepository.class),
                mock(PasswordEncoder.class),
                mock(AuthenticationManager.class),
                new JwtTokenProvider("unit-test-secret-unit-test-secret-1234", 60),
                "   "));
    }

    @Test
    void authServiceEnforces72ByteUtf8CapOnRegisterAndLogin() {
        AuthService authService = new AuthService(
                mock(UserRepository.class),
                mock(PasswordEncoder.class),
                mock(AuthenticationManager.class),
                new JwtTokenProvider("unit-test-secret-unit-test-secret-1234", 60),
                "VALID-INVITE-CODE");

        // 25 3-byte UTF-8 chars = 75 bytes (> 72), even though String.length() is only 25
        String multiBytePassword = "\u20AC".repeat(25);
        assertEquals(75, multiBytePassword.getBytes(StandardCharsets.UTF_8).length);

        ApiException regEx = assertThrows(ApiException.class, () -> authService.register(
                new RegisterRequest("student@school.edu", multiBytePassword, "Student", RoleEntity.STUDENT, null)));
        assertEquals(HttpStatus.BAD_REQUEST, regEx.getStatus());
        assertEquals("PASSWORD_TOO_LONG", regEx.getCode());

        assertThrows(BadCredentialsException.class, () -> authService.login(
                new LoginRequest("student@school.edu", multiBytePassword)));
    }

    @Test
    void passwordChangeAndEmailChangeInvalidateOpenResetTokens() {
        UserEntity user = userWithId(7L, "old@school.edu", RoleEntity.STUDENT);
        UserRepository userRepo = mock(UserRepository.class);
        UserAccountRepository accountRepo = mock(UserAccountRepository.class);
        UserProfileRepository profileRepo = mock(UserProfileRepository.class);
        PasswordResetTokenRepository tokenRepo = mock(PasswordResetTokenRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);

        when(userRepo.findByEmail("old@school.edu")).thenReturn(Optional.of(user));
        when(accountRepo.findPasswordHash(7L)).thenReturn("$2a$hash");
        when(encoder.matches("OldPass1!", "$2a$hash")).thenReturn(true);
        when(encoder.encode("NewPass1!")).thenReturn("$2a$newhash");

        PasswordService passwordService = new PasswordService(
                userRepo, accountRepo, tokenRepo, encoder, mock(ResetLinkSender.class),
                FIXED_CLOCK, 30, "http://localhost:5173");
        passwordService.changePassword("old@school.edu", "OldPass1!", "NewPass1!");
        verify(tokenRepo).invalidateOpenTokens(7L, NOW);

        ProfileService profileService = new ProfileService(
                userRepo, accountRepo, profileRepo, tokenRepo, encoder, FIXED_CLOCK);
        profileService.updateProfile("old@school.edu", new UpdateProfileRequest(
                "Alice", "new@school.edu", "2024-001", "BSCS", null, null, "OldPass1!"));
        verify(tokenRepo, org.mockito.Mockito.times(2)).invalidateOpenTokens(7L, NOW);
        verify(profileRepo).upsert(eq(7L), eq("2024-001"), eq("BSCS"), eq(null), eq(null), eq(NOW));
    }

    // ------------------------------------------------------------------ M-6

    @Test
    void closedProjectCanBeReopenedViaUpdateOrReopenWhilePreservingMinutePrecisionEdits() {
        UserEntity instructor = userWithId(1L, "prof@school.edu", RoleEntity.INSTRUCTOR);
        Instant pastStart = NOW.minus(7, ChronoUnit.DAYS).plusSeconds(17);
        Instant pastEnd = NOW.minus(1, ChronoUnit.DAYS).plusSeconds(42);
        ProjectEntity closedProject = new ProjectEntity(instructor, "Sprint 1", "desc", pastStart, pastEnd);
        ReflectionTestUtils.setField(closedProject, "id", 100L);

        UserRepository userRepo = mock(UserRepository.class);
        ProjectRepository projectRepo = mock(ProjectRepository.class);
        TeamRepository teamRepo = mock(TeamRepository.class);
        TeamMemberRepository memberRepo = mock(TeamMemberRepository.class);
        GradeOverrideRepository overrideRepo = mock(GradeOverrideRepository.class);
        GradingReportRepository reportRepo = mock(GradingReportRepository.class);

        when(userRepo.findByEmail("prof@school.edu")).thenReturn(Optional.of(instructor));
        when(projectRepo.findByIdAndInstructorId(100L, 1L)).thenReturn(Optional.of(closedProject));
        when(overrideRepo.existsByProjectId(100L)).thenReturn(true);

        ProjectService service = new ProjectService(
                projectRepo, teamRepo, memberRepo, userRepo, overrideRepo, reportRepo,
                new EvaluationWindowPolicy(FIXED_CLOCK), new UserAuthCache());

        // 1. Editing only title/description via minute-precision form preserves exact timestamps
        ProjectResponse edited = service.update(
                "prof@school.edu", 100L,
                new ProjectRequest("Sprint 1 (Final)", "updated desc",
                        pastStart.truncatedTo(ChronoUnit.MINUTES),
                        pastEnd.truncatedTo(ChronoUnit.MINUTES)));
        assertEquals("Sprint 1 (Final)", edited.title());
        assertEquals(pastStart, edited.evalStartDate());
        assertEquals(pastEnd, edited.evalEndDate());

        // 2. Reopening via dedicated endpoint rejects non-future deadlines
        ApiException pastReopen = assertThrows(ApiException.class, () -> service.reopen(
                "prof@school.edu", 100L, new ReopenProjectRequest(NOW.minus(1, ChronoUnit.HOURS))));
        assertEquals(HttpStatus.BAD_REQUEST, pastReopen.getStatus());
        assertEquals("DEADLINE_MUST_BE_FUTURE", pastReopen.getCode());

        // 3. Reopening via dedicated endpoint extends deadline even when overrides exist
        Instant newEnd = NOW.plus(4, ChronoUnit.DAYS);
        ProjectResponse reopened = service.reopen("prof@school.edu", 100L, new ReopenProjectRequest(newEnd));
        assertEquals(newEnd, reopened.evalEndDate());
        assertEquals(pastStart, reopened.evalStartDate());

        // 4. Reopening an already-open project fails with 409 PROJECT_NOT_CLOSED
        ApiException alreadyOpen = assertThrows(ApiException.class, () -> service.reopen(
                "prof@school.edu", 100L, new ReopenProjectRequest(NOW.plus(5, ChronoUnit.DAYS))));
        assertEquals(HttpStatus.CONFLICT, alreadyOpen.getStatus());
        assertEquals("PROJECT_NOT_CLOSED", alreadyOpen.getCode());

        // 5. Reopening a closed project via PUT update also succeeds
        ReflectionTestUtils.setField(closedProject, "evalEndDate", pastEnd);
        Instant updatedEnd = NOW.plus(3, ChronoUnit.DAYS);
        ProjectResponse reopenedViaUpdate = service.update(
                "prof@school.edu", 100L,
                new ProjectRequest("Sprint 1 (Reopened)", "desc", NOW.minus(1, ChronoUnit.HOURS), updatedEnd));
        assertEquals(updatedEnd, reopenedViaUpdate.evalEndDate());
    }

    @Test
    void projectUpdateStillAllowsClosingAnOpenProjectEarly() {
        UserEntity instructor = userWithId(1L, "prof@school.edu", RoleEntity.INSTRUCTOR);
        ProjectEntity openProject = new ProjectEntity(
                instructor, "Sprint 2", null, NOW.minus(1, ChronoUnit.HOURS), NOW.plus(5, ChronoUnit.DAYS));
        ReflectionTestUtils.setField(openProject, "id", 101L);

        UserRepository userRepo = mock(UserRepository.class);
        ProjectRepository projectRepo = mock(ProjectRepository.class);
        when(userRepo.findByEmail("prof@school.edu")).thenReturn(Optional.of(instructor));
        when(projectRepo.findByIdAndInstructorId(101L, 1L)).thenReturn(Optional.of(openProject));

        ProjectService service = new ProjectService(
                projectRepo, mock(TeamRepository.class), mock(TeamMemberRepository.class),
                userRepo, mock(GradeOverrideRepository.class), mock(GradingReportRepository.class),
                new EvaluationWindowPolicy(FIXED_CLOCK), new UserAuthCache());

        Instant closedStart = NOW.minus(2, ChronoUnit.DAYS);
        Instant closedEnd = NOW.minus(1, ChronoUnit.HOURS);
        ProjectResponse updated = service.update("prof@school.edu", 101L,
                new ProjectRequest("Sprint 2", null, closedStart, closedEnd));
        assertEquals(closedEnd, updated.evalEndDate());
    }

    private static UserEntity userWithId(Long id, String email, RoleEntity role) {
        UserEntity user = new UserEntity(email, "hash", "Test User", role);
        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }
}
