package com.peery.app.service;

import com.peery.app.controller.HealthController;
import com.peery.app.dto.CreateEvaluationRequest;
import com.peery.app.dto.EvaluationResponse;
import com.peery.app.dto.EvaluationState;
import com.peery.app.dto.InstructorTeamOverviewResponse;
import com.peery.app.dto.ScoreInput;
import com.peery.app.dto.StudentSummaryResponse;
import com.peery.app.dto.StudentTeamOverviewResponse;
import com.peery.app.entity.CriterionEntity;
import com.peery.app.entity.EvaluationEntity;
import com.peery.app.entity.ProjectEntity;
import com.peery.app.entity.RoleEntity;
import com.peery.app.entity.TeamEntity;
import com.peery.app.entity.TeamMemberEntity;
import com.peery.app.entity.UserEntity;
import com.peery.app.exception.ApiException;
import com.peery.app.repository.EvaluationRepository;
import com.peery.app.repository.ProjectRepository;
import com.peery.app.repository.TeamMemberRepository;
import com.peery.app.repository.TeamRepository;
import com.peery.app.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class TeamDirectoryAndHealthTest {

    private static final Instant NOW = Instant.parse("2026-04-10T12:00:00Z");
    private static final Clock FIXED_CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);

    @Test
    void listInstructorTeamsReturnsOwnedTeamsWithBatchedMembersAndState() {
        UserEntity instructor = user(1L, "prof@school.edu", "Prof A", RoleEntity.INSTRUCTOR);
        UserEntity ann = user(2L, "ann@school.edu", "Ann", RoleEntity.STUDENT);
        UserEntity ben = user(3L, "ben@school.edu", "Ben", RoleEntity.STUDENT);

        ProjectEntity openProject = new ProjectEntity(
                instructor, "Sprint 1", "Desc", NOW.minus(1, ChronoUnit.DAYS), NOW.plus(3, ChronoUnit.DAYS));
        ReflectionTestUtils.setField(openProject, "id", 10L);

        TeamEntity alpha = new TeamEntity(openProject, "Team Alpha");
        ReflectionTestUtils.setField(alpha, "id", 100L);
        TeamEntity emptyTeam = new TeamEntity(openProject, "Team Beta");
        ReflectionTestUtils.setField(emptyTeam, "id", 101L);

        UserRepository userRepo = mock(UserRepository.class);
        TeamRepository teamRepo = mock(TeamRepository.class);
        TeamMemberRepository memberRepo = mock(TeamMemberRepository.class);

        when(userRepo.findByEmail("prof@school.edu")).thenReturn(Optional.of(instructor));
        when(teamRepo.findByProjectInstructorIdWithProject(1L)).thenReturn(List.of(alpha, emptyTeam));
        when(memberRepo.findByTeamIdsWithStudent(Set.of(100L, 101L))).thenReturn(List.of(
                new TeamMemberEntity(alpha, ann),
                new TeamMemberEntity(alpha, ben)));

        TeamService service = new TeamService(
                mock(ProjectService.class), teamRepo, memberRepo, userRepo, new EvaluationWindowPolicy(FIXED_CLOCK));

        List<InstructorTeamOverviewResponse> result = service.listInstructorTeams("prof@school.edu");
        assertEquals(2, result.size());
        assertEquals("Team Alpha", result.get(0).name());
        assertEquals(10L, result.get(0).projectId());
        assertEquals(EvaluationState.OPEN, result.get(0).evaluationState());
        assertEquals(List.of("Ann", "Ben"),
                result.get(0).members().stream().map(StudentSummaryResponse::fullName).toList());
        assertTrue(result.get(1).members().isEmpty());
    }

    @Test
    void listInstructorTeamsReturnsEmptyListWhenNoTeamsExist() {
        UserEntity instructor = user(1L, "prof@school.edu", "Prof A", RoleEntity.INSTRUCTOR);
        UserRepository userRepo = mock(UserRepository.class);
        TeamRepository teamRepo = mock(TeamRepository.class);

        when(userRepo.findByEmail("prof@school.edu")).thenReturn(Optional.of(instructor));
        when(teamRepo.findByProjectInstructorIdWithProject(1L)).thenReturn(List.of());

        TeamService service = new TeamService(
                mock(ProjectService.class), teamRepo, mock(TeamMemberRepository.class),
                userRepo, new EvaluationWindowPolicy(FIXED_CLOCK));

        assertTrue(service.listInstructorTeams("prof@school.edu").isEmpty());
    }

    @Test
    void studentListMyTeamsIncludesCallerAndSortsBySoonestDeadline() {
        UserEntity instructor = user(1L, "prof@school.edu", "Prof A", RoleEntity.INSTRUCTOR);
        UserEntity ann = user(2L, "ann@school.edu", "Ann", RoleEntity.STUDENT);
        UserEntity ben = user(3L, "ben@school.edu", "Ben", RoleEntity.STUDENT);

        ProjectEntity laterProject = new ProjectEntity(
                instructor, "Later", null, NOW.minus(1, ChronoUnit.DAYS), NOW.plus(10, ChronoUnit.DAYS));
        ReflectionTestUtils.setField(laterProject, "id", 20L);
        ProjectEntity soonerProject = new ProjectEntity(
                instructor, "Sooner", "Desc", NOW.minus(2, ChronoUnit.DAYS), NOW.plus(2, ChronoUnit.DAYS));
        ReflectionTestUtils.setField(soonerProject, "id", 21L);

        TeamEntity teamLater = new TeamEntity(laterProject, "Team Two");
        ReflectionTestUtils.setField(teamLater, "id", 200L);
        TeamEntity teamSooner = new TeamEntity(soonerProject, "Team One");
        ReflectionTestUtils.setField(teamSooner, "id", 201L);

        TeamMemberEntity annLater = new TeamMemberEntity(teamLater, ann);
        TeamMemberEntity annSooner = new TeamMemberEntity(teamSooner, ann);
        TeamMemberEntity benSooner = new TeamMemberEntity(teamSooner, ben);

        UserRepository userRepo = mock(UserRepository.class);
        TeamMemberRepository memberRepo = mock(TeamMemberRepository.class);
        when(userRepo.findByEmail("ann@school.edu")).thenReturn(Optional.of(ann));
        when(memberRepo.findByStudentIdWithTeamAndProject(2L)).thenReturn(List.of(annLater, annSooner));
        when(memberRepo.findByTeamIdsWithStudent(Set.of(200L, 201L)))
                .thenReturn(List.of(annLater, annSooner, benSooner));

        StudentProjectService service = new StudentProjectService(
                userRepo, memberRepo, new EvaluationWindowPolicy(FIXED_CLOCK));

        List<StudentTeamOverviewResponse> teams = service.listMyTeams("ann@school.edu");
        assertEquals(2, teams.size());
        assertEquals("Team One", teams.get(0).name());
        assertEquals(EvaluationState.OPEN, teams.get(0).evaluationState());
        assertEquals(List.of(2L, 3L),
                teams.get(0).members().stream().map(StudentSummaryResponse::id).toList());
        assertEquals("Team Two", teams.get(1).name());
        assertEquals(List.of(2L),
                teams.get(1).members().stream().map(StudentSummaryResponse::id).toList());
    }

    @Test
    void evaluationAcceptsOneToTenAndRejectsOutOfRangeScores() {
        UserEntity instructor = user(1L, "prof@school.edu", "Prof A", RoleEntity.INSTRUCTOR);
        UserEntity ann = user(2L, "ann@school.edu", "Ann", RoleEntity.STUDENT);
        UserEntity ben = user(3L, "ben@school.edu", "Ben", RoleEntity.STUDENT);
        ProjectEntity project = new ProjectEntity(
                instructor, "Project 1", null, NOW.minus(1, ChronoUnit.DAYS), NOW.plus(5, ChronoUnit.DAYS));
        ReflectionTestUtils.setField(project, "id", 10L);
        TeamEntity team = new TeamEntity(project, "Team Alpha");
        ReflectionTestUtils.setField(team, "id", 100L);

        CriterionEntity c1 = criterion(1L, project, "Contribution", 1, 10, 1);
        CriterionEntity c2 = criterion(2L, project, "Reliability", 1, 10, 2);

        UserRepository userRepo = mock(UserRepository.class);
        ProjectRepository projectRepo = mock(ProjectRepository.class);
        TeamMemberRepository memberRepo = mock(TeamMemberRepository.class);
        EvaluationRepository evalRepo = mock(EvaluationRepository.class);
        CriterionService criterionService = mock(CriterionService.class);

        when(userRepo.findByEmail("ann@school.edu")).thenReturn(Optional.of(ann));
        when(projectRepo.findById(10L)).thenReturn(Optional.of(project));
        when(memberRepo.findByProjectIdAndStudentId(10L, 2L)).thenReturn(Optional.of(new TeamMemberEntity(team, ann)));
        when(memberRepo.findByProjectIdAndStudentId(10L, 3L)).thenReturn(Optional.of(new TeamMemberEntity(team, ben)));
        when(criterionService.getOrSeed(10L)).thenReturn(List.of(c1, c2));
        when(evalRepo.existsByProjectIdAndEvaluatorIdAndEvaluateeId(10L, 2L, 3L)).thenReturn(false);
        when(evalRepo.saveAndFlush(any(EvaluationEntity.class))).thenAnswer(inv -> {
            EvaluationEntity entity = inv.getArgument(0);
            ReflectionTestUtils.setField(entity, "id", 55L);
            ReflectionTestUtils.setField(entity, "version", 0L);
            return entity;
        });

        EvaluationService service = new EvaluationService(
                userRepo, projectRepo, memberRepo, evalRepo, criterionService,
                new EvaluationWindowPolicy(FIXED_CLOCK));

        EvaluationResponse created = service.create("ann@school.edu", new CreateEvaluationRequest(
                10L, 3L, List.of(new ScoreInput(1L, 1), new ScoreInput(2L, 10)), "Solid work"));
        assertEquals(List.of(1, 10), created.scores().stream().map(s -> s.score()).toList());

        ApiException tooLow = assertThrows(ApiException.class, () -> service.create("ann@school.edu",
                new CreateEvaluationRequest(10L, 3L, List.of(new ScoreInput(1L, 0), new ScoreInput(2L, 5)), null)));
        assertEquals(HttpStatus.BAD_REQUEST, tooLow.getStatus());
        assertEquals("INVALID_SCORES", tooLow.getCode());

        ApiException tooHigh = assertThrows(ApiException.class, () -> service.create("ann@school.edu",
                new CreateEvaluationRequest(10L, 3L, List.of(new ScoreInput(1L, 5), new ScoreInput(2L, 11)), null)));
        assertEquals(HttpStatus.BAD_REQUEST, tooHigh.getStatus());
        assertEquals("INVALID_SCORES", tooHigh.getCode());
    }

    @Test
    void healthControllerReturnsUpAndServiceUnavailableOnDatabaseFailure() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        HealthController controller = new HealthController(jdbc);

        when(jdbc.queryForObject("SELECT 1", Integer.class)).thenReturn(1);
        ResponseEntity<Map<String, String>> ok = controller.health();
        assertEquals(HttpStatus.OK, ok.getStatusCode());
        assertEquals("UP", ok.getBody().get("database"));

        when(jdbc.queryForObject("SELECT 1", Integer.class)).thenThrow(new RuntimeException("connection refused"));
        ResponseEntity<Map<String, String>> down = controller.health();
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, down.getStatusCode());
        assertEquals("DOWN", down.getBody().get("database"));
    }

    private static UserEntity user(Long id, String email, String fullName, RoleEntity role) {
        UserEntity u = new UserEntity(email, "hash", fullName, role);
        ReflectionTestUtils.setField(u, "id", id);
        return u;
    }

    private static CriterionEntity criterion(Long id, ProjectEntity project, String name, int min, int max, int order) {
        try {
            var ctor = CriterionEntity.class.getDeclaredConstructor();
            ctor.setAccessible(true);
            CriterionEntity c = ctor.newInstance();
            ReflectionTestUtils.setField(c, "id", id);
            ReflectionTestUtils.setField(c, "project", project);
            ReflectionTestUtils.setField(c, "name", name);
            ReflectionTestUtils.setField(c, "minScore", min);
            ReflectionTestUtils.setField(c, "maxScore", max);
            ReflectionTestUtils.setField(c, "displayOrder", order);
            return c;
        } catch (ReflectiveOperationException e) {
            throw new AssertionError(e);
        }
    }
}
