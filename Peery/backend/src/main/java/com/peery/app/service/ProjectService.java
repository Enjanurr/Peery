package com.peery.app.service;

import com.peery.app.dto.EvaluationState;
import com.peery.app.dto.ProjectCountRow;
import com.peery.app.dto.ProjectDetailResponse;
import com.peery.app.dto.ProjectRequest;
import com.peery.app.dto.ProjectResponse;
import com.peery.app.dto.ReopenProjectRequest;
import com.peery.app.dto.StudentSummaryResponse;
import com.peery.app.dto.TeamResponse;
import com.peery.app.entity.ProjectEntity;
import com.peery.app.entity.RoleEntity;
import com.peery.app.entity.TeamEntity;
import com.peery.app.entity.TeamMemberEntity;
import com.peery.app.entity.UserEntity;
import com.peery.app.exception.ApiException;
import com.peery.app.repository.GradeOverrideRepository;
import com.peery.app.repository.GradingReportRepository;
import com.peery.app.repository.ProjectRepository;
import com.peery.app.repository.TeamMemberRepository;
import com.peery.app.repository.TeamRepository;
import com.peery.app.repository.UserRepository;
import com.peery.app.security.UserAuthCache;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final UserRepository userRepository;
    private final GradeOverrideRepository gradeOverrideRepository;
    private final GradingReportRepository gradingReportRepository;
    private final EvaluationWindowPolicy windowPolicy;
    private final UserAuthCache userAuthCache;

    @Autowired
    public ProjectService(ProjectRepository projectRepository,
                          TeamRepository teamRepository,
                          TeamMemberRepository teamMemberRepository,
                          UserRepository userRepository,
                          GradeOverrideRepository gradeOverrideRepository,
                          GradingReportRepository gradingReportRepository,
                          EvaluationWindowPolicy windowPolicy,
                          UserAuthCache userAuthCache) {
        this.projectRepository = projectRepository;
        this.teamRepository = teamRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.userRepository = userRepository;
        this.gradeOverrideRepository = gradeOverrideRepository;
        this.gradingReportRepository = gradingReportRepository;
        this.windowPolicy = windowPolicy;
        this.userAuthCache = userAuthCache;
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> list(String email) {
        Long instructorId = currentUserId(email);
        List<ProjectEntity> projects =
                projectRepository.findByInstructorIdOrderByCreatedAtDesc(instructorId);
        if (projects.isEmpty()) {
            return List.of();
        }

        List<Long> ids = projects.stream().map(ProjectEntity::getId).toList();
        Map<Long, Long> teamCounts = toMap(teamRepository.countByProjectIds(ids));
        Map<Long, Long> studentCounts = toMap(teamMemberRepository.countByProjectIds(ids));
        Map<Long, Long> openReportCounts = toMap(gradingReportRepository.countOpenByProjectIds(ids));

        return projects.stream()
                .map(p -> toResponse(p,
                        teamCounts.getOrDefault(p.getId(), 0L),
                        studentCounts.getOrDefault(p.getId(), 0L),
                        openReportCounts.getOrDefault(p.getId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProjectDetailResponse get(String email, Long projectId) {
        ProjectEntity project = getOwnedProject(email, projectId);

        List<TeamEntity> teams = teamRepository.findByProjectIdOrderByNameAsc(projectId);
        List<TeamMemberEntity> members = teamMemberRepository.findByProjectIdWithStudent(projectId);
        boolean hasOverrides = gradeOverrideRepository.existsByProjectId(projectId);
        long openReportCount = gradingReportRepository.countOpenByProjectId(projectId);

        Map<Long, List<StudentSummaryResponse>> membersByTeam = new HashMap<>();
        for (TeamMemberEntity member : members) {
            membersByTeam
                    .computeIfAbsent(member.getTeam().getId(), k -> new ArrayList<>())
                    .add(StudentSummaryResponse.from(member.getStudent()));
        }

        List<TeamResponse> teamResponses = teams.stream()
                .map(t -> new TeamResponse(t.getId(), t.getName(),
                        membersByTeam.getOrDefault(t.getId(), List.of())))
                .toList();

        return new ProjectDetailResponse(
                project.getId(),
                project.getTitle(),
                project.getDescription(),
                project.getEvalStartDate(),
                project.getEvalEndDate(),
                teams.size(),
                members.size(),
                project.getCreatedAt(),
                teamResponses,
                hasOverrides,
                openReportCount);
    }

    @Transactional
    public ProjectResponse create(String email, ProjectRequest request) {
        UserEntity instructor = currentUser(email);
        validateWindow(request.evalStartDate(), request.evalEndDate());

        ProjectEntity project = new ProjectEntity(
                instructor,
                request.title().trim(),
                blankToNull(request.description()),
                request.evalStartDate(),
                request.evalEndDate());

        return toResponse(projectRepository.save(project), 0, 0, 0);
    }

    @Transactional
    public ProjectResponse update(String email, Long projectId, ProjectRequest request) {
        ProjectEntity project = getOwnedProject(email, projectId);
        validateWindow(request.evalStartDate(), request.evalEndDate());

        Instant nextStart = request.evalStartDate();
        Instant nextEnd = request.evalEndDate();
        boolean datesChanged = !sameMinute(nextStart, project.getEvalStartDate())
                || !sameMinute(nextEnd, project.getEvalEndDate());

        // Preserve exact stored timestamps when only title/description is edited via minute-precision inputs.
        if (!datesChanged) {
            nextStart = project.getEvalStartDate();
            nextEnd = project.getEvalEndDate();
        }

        project.update(
                request.title().trim(),
                blankToNull(request.description()),
                nextStart,
                nextEnd);

        return toResponse(project,
                teamRepository.countByProjectId(projectId),
                teamMemberRepository.countByProjectId(projectId),
                gradingReportRepository.countOpenByProjectId(projectId));
    }

    @Transactional
    public ProjectResponse reopen(String email, Long projectId, ReopenProjectRequest request) {
        ProjectEntity project = getOwnedProject(email, projectId);
        if (windowPolicy.stateOf(project) != EvaluationState.CLOSED) {
            throw new ApiException(HttpStatus.CONFLICT, "PROJECT_NOT_CLOSED",
                    "Only closed projects can be reopened");
        }
        Instant nextEnd = request.evalEndDate();
        if (!nextEnd.isAfter(windowPolicy.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "DEADLINE_MUST_BE_FUTURE",
                    "New evaluation deadline must be in the future");
        }
        if (!nextEnd.isAfter(project.getEvalStartDate())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DATE_RANGE",
                    "Evaluation deadline must be after the start date");
        }

        // Preserve evalStartDate, existing evaluations, and append-only grade_overrides audit history.
        project.update(project.getTitle(), project.getDescription(), project.getEvalStartDate(), nextEnd);

        return toResponse(project,
                teamRepository.countByProjectId(projectId),
                teamMemberRepository.countByProjectId(projectId),
                gradingReportRepository.countOpenByProjectId(projectId));
    }

    @Transactional
    public void delete(String email, Long projectId) {
        ProjectEntity project = getOwnedProject(email, projectId);
        projectRepository.delete(project); // cascades to teams and members
    }

    @Transactional(readOnly = true)
    public List<StudentSummaryResponse> listStudents(String email) {
        currentUserId(email);
        return userRepository.findByRoleOrderByFullNameAsc(RoleEntity.STUDENT).stream()
                .map(StudentSummaryResponse::from)
                .toList();
    }

    /**
     * Loads a project only if it belongs to the signed-in instructor.
     * Someone else's project is reported as 404 so ids cannot be probed.
     */
    @Transactional(readOnly = true)
    public ProjectEntity getOwnedProject(String email, Long projectId) {
        Long instructorId = currentUserId(email);
        return projectRepository.findByIdAndInstructorId(projectId, instructorId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "PROJECT_NOT_FOUND", "Project not found"));
    }

    private Long currentUserId(String email) {
        return userAuthCache.findIdByEmail(email)
                .orElseGet(() -> currentUser(email).getId());
    }

    private UserEntity currentUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "User no longer exists"));
    }

    private static boolean sameMinute(Instant a, Instant b) {
        return a.truncatedTo(ChronoUnit.MINUTES).equals(b.truncatedTo(ChronoUnit.MINUTES));
    }

    private static void validateWindow(Instant start, Instant end) {
        if (!end.isAfter(start)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DATE_RANGE",
                    "Evaluation deadline must be after the start date");
        }
    }

    private static String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static Map<Long, Long> toMap(List<ProjectCountRow> rows) {
        return rows.stream().collect(Collectors.toMap(ProjectCountRow::projectId, ProjectCountRow::total));
    }

    private static ProjectResponse toResponse(ProjectEntity p,
                                              long teamCount,
                                              long studentCount,
                                              long openReportCount) {
        return new ProjectResponse(
                p.getId(),
                p.getTitle(),
                p.getDescription(),
                p.getEvalStartDate(),
                p.getEvalEndDate(),
                teamCount,
                studentCount,
                p.getCreatedAt(),
                openReportCount);
    }
}
