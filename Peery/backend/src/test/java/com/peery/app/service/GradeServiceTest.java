package com.peery.app.service;

import com.peery.app.dto.ResultsVisibility;
import com.peery.app.dto.StudentGradeResponse;
import com.peery.app.dto.StudentResultSummaryDTO;
import com.peery.app.entity.GradeOverrideEntity;
import com.peery.app.entity.OverrideAction;
import com.peery.app.entity.ProjectEntity;
import com.peery.app.entity.RoleEntity;
import com.peery.app.entity.UserEntity;
import com.peery.app.repository.GradeOverrideRepository;
import com.peery.app.repository.TeamMemberRepository;
import com.peery.app.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class GradeServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-06T08:00:00Z");
    private static final long PROJECT_ID = 1L;
    private static final long STUDENT_ID = 7L;
    private static final String STUDENT_EMAIL = "student@school.edu";

    @Test
    void returnsNullPercentsWhenResultsWithheldAndNoOverride() {
        GradeOverrideRepository overrideRepo = mock(GradeOverrideRepository.class);
        ResultsService resultsService = mock(ResultsService.class);
        GradeService service = createService(overrideRepo, resultsService);

        when(resultsService.getStudentSummary(STUDENT_EMAIL, PROJECT_ID))
                .thenReturn(summary(ResultsVisibility.INSUFFICIENT_RESPONSES, null));
        when(overrideRepo.findFirstByProjectIdAndStudentIdOrderByIdDesc(PROJECT_ID, STUDENT_ID))
                .thenReturn(Optional.empty());

        StudentGradeResponse response = service.getStudentGrade(STUDENT_EMAIL, PROJECT_ID);

        assertEquals(PROJECT_ID, response.projectId());
        assertNull(response.computedPercent());
        assertNull(response.finalPercent());
        assertFalse(response.adjusted());
        assertNull(response.adjustedAt());
        assertNull(response.reason());
    }

    @Test
    void returnsNullPercentsWhenResultsWithheldAndOverrideRevoked() {
        GradeOverrideRepository overrideRepo = mock(GradeOverrideRepository.class);
        ResultsService resultsService = mock(ResultsService.class);
        GradeService service = createService(overrideRepo, resultsService);

        GradeOverrideEntity revoked = new GradeOverrideEntity(
                mock(ProjectEntity.class),
                mock(UserEntity.class),
                mock(UserEntity.class),
                OverrideAction.REVOKE,
                null,
                null,
                "Restoring original peer grade.",
                NOW);

        when(resultsService.getStudentSummary(STUDENT_EMAIL, PROJECT_ID))
                .thenReturn(summary(ResultsVisibility.INSUFFICIENT_RESPONSES, null));
        when(overrideRepo.findFirstByProjectIdAndStudentIdOrderByIdDesc(PROJECT_ID, STUDENT_ID))
                .thenReturn(Optional.of(revoked));

        StudentGradeResponse response = service.getStudentGrade(STUDENT_EMAIL, PROJECT_ID);

        assertEquals(PROJECT_ID, response.projectId());
        assertNull(response.computedPercent());
        assertNull(response.finalPercent());
        assertFalse(response.adjusted());
        assertNull(response.adjustedAt());
        assertNull(response.reason());
    }

    @Test
    void returnsOverridePercentWhenResultsWithheldAndOverrideActive() {
        GradeOverrideRepository overrideRepo = mock(GradeOverrideRepository.class);
        ResultsService resultsService = mock(ResultsService.class);
        GradeService service = createService(overrideRepo, resultsService);

        GradeOverrideEntity active = new GradeOverrideEntity(
                mock(ProjectEntity.class),
                mock(UserEntity.class),
                mock(UserEntity.class),
                OverrideAction.SET,
                new BigDecimal("88.50"),
                null,
                "Adjusted after instructor review.",
                NOW);

        when(resultsService.getStudentSummary(STUDENT_EMAIL, PROJECT_ID))
                .thenReturn(summary(ResultsVisibility.INSUFFICIENT_RESPONSES, null));
        when(overrideRepo.findFirstByProjectIdAndStudentIdOrderByIdDesc(PROJECT_ID, STUDENT_ID))
                .thenReturn(Optional.of(active));

        StudentGradeResponse response = service.getStudentGrade(STUDENT_EMAIL, PROJECT_ID);

        assertEquals(PROJECT_ID, response.projectId());
        assertNull(response.computedPercent());
        assertEquals(88.5, response.finalPercent());
        assertTrue(response.adjusted());
        assertEquals(NOW, response.adjustedAt());
        assertEquals("Adjusted after instructor review.", response.reason());
    }

    @Test
    void returnsComputedPercentWhenResultsAvailableAndNoOverride() {
        GradeOverrideRepository overrideRepo = mock(GradeOverrideRepository.class);
        ResultsService resultsService = mock(ResultsService.class);
        GradeService service = createService(overrideRepo, resultsService);

        when(resultsService.getStudentSummary(STUDENT_EMAIL, PROJECT_ID))
                .thenReturn(summary(ResultsVisibility.AVAILABLE, 76.25));
        when(overrideRepo.findFirstByProjectIdAndStudentIdOrderByIdDesc(PROJECT_ID, STUDENT_ID))
                .thenReturn(Optional.empty());

        StudentGradeResponse response = service.getStudentGrade(STUDENT_EMAIL, PROJECT_ID);

        assertEquals(PROJECT_ID, response.projectId());
        assertEquals(76.25, response.computedPercent());
        assertEquals(76.25, response.finalPercent());
        assertFalse(response.adjusted());
        assertNull(response.adjustedAt());
        assertNull(response.reason());
    }

    private static GradeService createService(GradeOverrideRepository overrideRepo, ResultsService resultsService) {
        UserRepository userRepo = mock(UserRepository.class);
        UserEntity student = new UserEntity(STUDENT_EMAIL, "hash", "Student User", RoleEntity.STUDENT);
        ReflectionTestUtils.setField(student, "id", STUDENT_ID);
        when(userRepo.findByEmail(STUDENT_EMAIL)).thenReturn(Optional.of(student));

        return new GradeService(
                userRepo,
                mock(TeamMemberRepository.class),
                overrideRepo,
                mock(ProjectService.class),
                resultsService,
                new EvaluationWindowPolicy(Clock.fixed(NOW, ZoneOffset.UTC)));
    }

    private static StudentResultSummaryDTO summary(ResultsVisibility visibility, Double overallPercent) {
        return new StudentResultSummaryDTO(
                PROJECT_ID,
                "App Development",
                "kj",
                visibility,
                visibility == ResultsVisibility.AVAILABLE ? 2 : null,
                visibility == ResultsVisibility.AVAILABLE ? 7.86 : null,
                overallPercent,
                List.of(),
                List.of(),
                visibility == ResultsVisibility.AVAILABLE ? null : "Withheld for anonymity",
                NOW);
    }
}
