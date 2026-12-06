package com.peery.app.service;

import com.peery.app.dto.CreateGradingReportRequest;
import com.peery.app.dto.InstructorGradingReportResponse;
import com.peery.app.dto.StudentGradingReportResponse;
import com.peery.app.dto.UpdateGradingReportRequest;
import com.peery.app.entity.GradingReportEntity;
import com.peery.app.entity.ProjectEntity;
import com.peery.app.entity.ReportCategory;
import com.peery.app.entity.ReportStatus;
import com.peery.app.entity.RoleEntity;
import com.peery.app.entity.TeamEntity;
import com.peery.app.entity.TeamMemberEntity;
import com.peery.app.entity.UserEntity;
import com.peery.app.exception.ApiException;
import com.peery.app.repository.GradingReportRepository;
import com.peery.app.repository.ProjectRepository;
import com.peery.app.repository.TeamMemberRepository;
import com.peery.app.repository.UserRepository;
import com.peery.app.security.UserAuthCache;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class GradingReportServiceTest {

    private static final Instant NOW = Instant.parse("2026-04-10T12:00:00Z");
    private static final Clock FIXED_CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);

    @Test
    void studentCanReportWhileOpenOrClosedAndRejectsInvalidCases() {
        UserEntity instructor = user(1L, "prof@school.edu", "Prof A", RoleEntity.INSTRUCTOR);
        UserEntity ann = user(2L, "ann@school.edu", "Ann", RoleEntity.STUDENT);
        UserEntity ben = user(3L, "ben@school.edu", "Ben", RoleEntity.STUDENT);
        UserEntity outsider = user(4L, "out@school.edu", "Outsider", RoleEntity.STUDENT);

        ProjectEntity notOpen = new ProjectEntity(
                instructor, "Future", null, NOW.plus(1, ChronoUnit.DAYS), NOW.plus(5, ChronoUnit.DAYS));
        ReflectionTestUtils.setField(notOpen, "id", 10L);
        ProjectEntity closed = new ProjectEntity(
                instructor, "Past", null, NOW.minus(5, ChronoUnit.DAYS), NOW.minus(1, ChronoUnit.DAYS));
        ReflectionTestUtils.setField(closed, "id", 11L);

        TeamEntity teamFuture = new TeamEntity(notOpen, "Team A");
        ReflectionTestUtils.setField(teamFuture, "id", 100L);
        TeamEntity teamClosed = new TeamEntity(closed, "Team A");
        ReflectionTestUtils.setField(teamClosed, "id", 101L);

        UserRepository userRepo = mock(UserRepository.class);
        ProjectRepository projectRepo = mock(ProjectRepository.class);
        TeamMemberRepository memberRepo = mock(TeamMemberRepository.class);
        GradingReportRepository reportRepo = mock(GradingReportRepository.class);

        when(userRepo.findByEmail("ann@school.edu")).thenReturn(Optional.of(ann));
        when(projectRepo.findById(10L)).thenReturn(Optional.of(notOpen));
        when(projectRepo.findById(11L)).thenReturn(Optional.of(closed));
        when(memberRepo.findByProjectIdAndStudentId(10L, 2L)).thenReturn(Optional.of(new TeamMemberEntity(teamFuture, ann)));
        when(memberRepo.findByProjectIdAndStudentId(11L, 2L)).thenReturn(Optional.of(new TeamMemberEntity(teamClosed, ann)));
        when(memberRepo.findByProjectIdAndStudentId(11L, 3L)).thenReturn(Optional.of(new TeamMemberEntity(teamClosed, ben)));
        when(memberRepo.findByProjectIdAndStudentId(11L, 4L)).thenReturn(Optional.empty());
        when(reportRepo.save(any(GradingReportEntity.class))).thenAnswer(inv -> {
            GradingReportEntity entity = inv.getArgument(0);
            ReflectionTestUtils.setField(entity, "id", 77L);
            return entity;
        });

        GradingReportService service = new GradingReportService(
                userRepo, projectRepo, memberRepo, reportRepo, mock(ProjectService.class),
                new EvaluationWindowPolicy(FIXED_CLOCK), new UserAuthCache());

        String validDesc = "I suspect Ben gave retaliatory 1/10 scores after a disagreement.";

        // 1. NOT_OPEN project is rejected
        ApiException notOpenEx = assertThrows(ApiException.class, () -> service.create(
                "ann@school.edu", 10L,
                new CreateGradingReportRequest(null, ReportCategory.UNFAIR_RATING, validDesc)));
        assertEquals(HttpStatus.UNPROCESSABLE_ENTITY, notOpenEx.getStatus());
        assertEquals("EVALUATION_NOT_OPEN", notOpenEx.getCode());

        // 2. Self-report rejected
        ApiException selfEx = assertThrows(ApiException.class, () -> service.create(
                "ann@school.edu", 11L,
                new CreateGradingReportRequest(2L, ReportCategory.UNFAIR_RATING, validDesc)));
        assertEquals(HttpStatus.BAD_REQUEST, selfEx.getStatus());
        assertEquals("SELF_REPORT", selfEx.getCode());

        // 3. Non-teammate rejected
        ApiException outsiderEx = assertThrows(ApiException.class, () -> service.create(
                "ann@school.edu", 11L,
                new CreateGradingReportRequest(4L, ReportCategory.COLLUSION, validDesc)));
        assertEquals(HttpStatus.FORBIDDEN, outsiderEx.getStatus());
        assertEquals("NOT_A_TEAMMATE", outsiderEx.getCode());

        // 4. Too-short description rejected
        ApiException shortEx = assertThrows(ApiException.class, () -> service.create(
                "ann@school.edu", 11L,
                new CreateGradingReportRequest(3L, ReportCategory.NON_SERIOUS_GRADING, "too short")));
        assertEquals(HttpStatus.BAD_REQUEST, shortEx.getStatus());
        assertEquals("DESCRIPTION_TOO_SHORT", shortEx.getCode());

        // 5. Valid CLOSED-window report succeeds
        StudentGradingReportResponse created = service.create(
                "ann@school.edu", 11L,
                new CreateGradingReportRequest(3L, ReportCategory.UNFAIR_RATING, "  " + validDesc + "  "));
        assertEquals(77L, created.id());
        assertEquals(ReportStatus.OPEN, created.status());
        assertEquals("Ben", created.reportedStudent().fullName());
        assertEquals(validDesc, created.description());
    }

    @Test
    void instructorUpdatesStatusAndResolutionNoteWithResolvedTimestamps() {
        UserEntity instructor = user(1L, "prof@school.edu", "Prof A", RoleEntity.INSTRUCTOR);
        UserEntity ann = user(2L, "ann@school.edu", "Ann", RoleEntity.STUDENT);
        ProjectEntity project = new ProjectEntity(
                instructor, "Sprint 1", null, NOW.minus(5, ChronoUnit.DAYS), NOW.minus(1, ChronoUnit.DAYS));
        ReflectionTestUtils.setField(project, "id", 11L);
        TeamEntity team = new TeamEntity(project, "Team Alpha");

        GradingReportEntity entity = new GradingReportEntity(
                project, team, ann, null, ReportCategory.COLLUSION,
                "Two teammates appear to have coordinated identical low scores.", NOW.minus(2, ChronoUnit.HOURS));
        ReflectionTestUtils.setField(entity, "id", 55L);

        UserRepository userRepo = mock(UserRepository.class);
        ProjectService projectService = mock(ProjectService.class);
        GradingReportRepository reportRepo = mock(GradingReportRepository.class);

        when(projectService.getOwnedProject("prof@school.edu", 11L)).thenReturn(project);
        when(userRepo.findByEmail("prof@school.edu")).thenReturn(Optional.of(instructor));
        when(reportRepo.findByIdAndProjectIdWithDetails(55L, 11L)).thenReturn(Optional.of(entity));
        when(reportRepo.findByProjectIdWithDetails(11L)).thenReturn(List.of(entity));

        GradingReportService service = new GradingReportService(
                userRepo, mock(ProjectRepository.class), mock(TeamMemberRepository.class),
                reportRepo, projectService, new EvaluationWindowPolicy(FIXED_CLOCK), new UserAuthCache());

        InstructorGradingReportResponse resolved = service.updateStatus(
                "prof@school.edu", 11L, 55L,
                new UpdateGradingReportRequest(ReportStatus.RESOLVED, "Reviewed attribution and adjusted grades."));
        assertEquals(ReportStatus.RESOLVED, resolved.status());
        assertEquals("Reviewed attribution and adjusted grades.", resolved.resolutionNote());
        assertNotNull(resolved.resolvedAt());
        assertEquals("Prof A", resolved.resolvedBy().fullName());

        InstructorGradingReportResponse reopenedReview = service.updateStatus(
                "prof@school.edu", 11L, 55L,
                new UpdateGradingReportRequest(ReportStatus.UNDER_REVIEW, "   "));
        assertEquals(ReportStatus.UNDER_REVIEW, reopenedReview.status());
        assertNull(reopenedReview.resolutionNote());
        assertNull(reopenedReview.resolvedAt());
        assertNull(reopenedReview.resolvedBy());

        assertEquals(1, service.listForProject("prof@school.edu", 11L).size());
    }

    private static UserEntity user(Long id, String email, String fullName, RoleEntity role) {
        UserEntity u = new UserEntity(email, "hash", fullName, role);
        ReflectionTestUtils.setField(u, "id", id);
        return u;
    }
}
