package com.peery.app.service;

import com.peery.app.dto.CreateGradingReportRequest;
import com.peery.app.dto.EvaluationState;
import com.peery.app.dto.InstructorGradingReportResponse;
import com.peery.app.dto.PersonRef;
import com.peery.app.dto.StudentGradingReportResponse;
import com.peery.app.dto.UpdateGradingReportRequest;
import com.peery.app.entity.GradingReportEntity;
import com.peery.app.entity.ProjectEntity;
import com.peery.app.entity.ReportStatus;
import com.peery.app.entity.TeamMemberEntity;
import com.peery.app.entity.UserEntity;
import com.peery.app.exception.ApiException;
import com.peery.app.repository.GradingReportRepository;
import com.peery.app.repository.ProjectRepository;
import com.peery.app.repository.TeamMemberRepository;
import com.peery.app.repository.UserRepository;
import com.peery.app.security.UserAuthCache;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class GradingReportService {

    private static final Logger log = LoggerFactory.getLogger(GradingReportService.class);
    private static final int DESCRIPTION_MIN = 20;
    private static final int DESCRIPTION_MAX = 2000;
    private static final int NOTE_MAX = 1000;

    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final GradingReportRepository reportRepository;
    private final ProjectService projectService;
    private final EvaluationWindowPolicy windowPolicy;
    private final UserAuthCache userAuthCache;

    public GradingReportService(UserRepository userRepository,
                                ProjectRepository projectRepository,
                                TeamMemberRepository teamMemberRepository,
                                GradingReportRepository reportRepository,
                                ProjectService projectService,
                                EvaluationWindowPolicy windowPolicy,
                                UserAuthCache userAuthCache) {
        this.userRepository = userRepository;
        this.projectRepository = projectRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.reportRepository = reportRepository;
        this.projectService = projectService;
        this.windowPolicy = windowPolicy;
        this.userAuthCache = userAuthCache;
    }

    // -------------------------------------------------------------- student

    @Transactional(readOnly = true)
    public List<StudentGradingReportResponse> listMine(String email, Long projectId) {
        Long studentId = currentUserId(email);
        requireProject(projectId);
        requireMembership(projectId, studentId);
        return listMineForStudent(projectId, studentId);
    }

    @Transactional(readOnly = true)
    public List<StudentGradingReportResponse> listMineForStudent(Long projectId, Long studentId) {
        return reportRepository.findMineWithDetails(projectId, studentId).stream()
                .map(GradingReportService::toStudentResponse)
                .toList();
    }

    @Transactional
    public StudentGradingReportResponse create(String email, Long projectId, CreateGradingReportRequest request) {
        UserEntity reporter = currentUser(email);
        ProjectEntity project = requireProject(projectId);
        TeamMemberEntity membership = requireMembership(projectId, reporter.getId());

        if (windowPolicy.stateOf(project) == EvaluationState.NOT_OPEN) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "EVALUATION_NOT_OPEN",
                    "Grading concerns can be reported once the evaluation window opens on "
                            + project.getEvalStartDate());
        }

        String description = cleanDescription(request.description());

        UserEntity reportedStudent = null;
        if (request.reportedStudentId() != null) {
            if (request.reportedStudentId().equals(reporter.getId())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "SELF_REPORT",
                        "You cannot report yourself");
            }
            Long myTeamId = membership.getTeam().getId();
            reportedStudent = teamMemberRepository.findByProjectIdAndStudentId(projectId, request.reportedStudentId())
                    .filter(m -> m.getTeam().getId().equals(myTeamId))
                    .map(TeamMemberEntity::getStudent)
                    .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "NOT_A_TEAMMATE",
                            "You can only report a member of your own team"));
        }

        GradingReportEntity saved = reportRepository.save(new GradingReportEntity(
                project,
                membership.getTeam(),
                reporter,
                reportedStudent,
                request.category(),
                description,
                windowPolicy.now()));

        log.info("Grading report submitted: projectId={} reporterId={} category={} reportedStudentId={}",
                projectId, reporter.getId(), request.category(), request.reportedStudentId());
        return toStudentResponse(saved);
    }

    // ----------------------------------------------------------- instructor

    @Transactional(readOnly = true)
    public List<InstructorGradingReportResponse> listForProject(String email, Long projectId) {
        projectService.getOwnedProject(email, projectId);
        return reportRepository.findByProjectIdWithDetails(projectId).stream()
                .map(GradingReportService::toInstructorResponse)
                .toList();
    }

    @Transactional
    public InstructorGradingReportResponse updateStatus(String email,
                                                        Long projectId,
                                                        Long reportId,
                                                        UpdateGradingReportRequest request) {
        projectService.getOwnedProject(email, projectId);
        UserEntity instructor = currentUser(email);

        GradingReportEntity report = reportRepository.findByIdAndProjectIdWithDetails(reportId, projectId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "REPORT_NOT_FOUND",
                        "Grading report not found"));

        String note = cleanResolutionNote(request.resolutionNote());
        Instant now = windowPolicy.now();
        report.updateReview(request.status(), note, instructor, now);

        log.info("Grading report updated: projectId={} reportId={} status={} instructor={}",
                projectId, reportId, request.status(), email);
        return toInstructorResponse(report);
    }

    // -------------------------------------------------------------- helpers

    private Long currentUserId(String email) {
        return userAuthCache.findIdByEmail(email)
                .orElseGet(() -> currentUser(email).getId());
    }

    private UserEntity currentUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "User no longer exists"));
    }

    private ProjectEntity requireProject(Long projectId) {
        return projectRepository.findById(projectId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "PROJECT_NOT_FOUND", "Project not found"));
    }

    private TeamMemberEntity requireMembership(Long projectId, Long studentId) {
        return teamMemberRepository.findByProjectIdAndStudentId(projectId, studentId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.FORBIDDEN, "NOT_TEAM_MEMBER", "You are not on a team in this project"));
    }

    static String cleanDescription(String description) {
        String trimmed = description == null ? "" : description.strip();
        int codePoints = trimmed.codePointCount(0, trimmed.length());
        if (codePoints < DESCRIPTION_MIN) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "DESCRIPTION_TOO_SHORT",
                    "Please provide at least " + DESCRIPTION_MIN + " characters describing the concern");
        }
        if (codePoints > DESCRIPTION_MAX) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "DESCRIPTION_TOO_LONG",
                    "Description must be at most " + DESCRIPTION_MAX + " characters");
        }
        return trimmed;
    }

    static String cleanResolutionNote(String resolutionNote) {
        if (resolutionNote == null) {
            return null;
        }
        String trimmed = resolutionNote.strip();
        if (trimmed.isEmpty()) {
            return null;
        }
        int codePoints = trimmed.codePointCount(0, trimmed.length());
        if (codePoints > NOTE_MAX) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "NOTE_TOO_LONG",
                    "Resolution note must be at most " + NOTE_MAX + " characters");
        }
        return trimmed;
    }

    static StudentGradingReportResponse toStudentResponse(GradingReportEntity r) {
        return new StudentGradingReportResponse(
                r.getId(),
                r.getProject().getId(),
                toPersonRef(r.getReportedStudent()),
                r.getCategory(),
                r.getDescription(),
                r.getStatus(),
                r.getResolutionNote(),
                r.getCreatedAt(),
                r.getUpdatedAt(),
                r.getResolvedAt());
    }

    private static InstructorGradingReportResponse toInstructorResponse(GradingReportEntity r) {
        return new InstructorGradingReportResponse(
                r.getId(),
                r.getProject().getId(),
                r.getTeam() == null ? "(no team)" : r.getTeam().getName(),
                toPersonRef(r.getReporter()),
                toPersonRef(r.getReportedStudent()),
                r.getCategory(),
                r.getDescription(),
                r.getStatus(),
                r.getResolutionNote(),
                toPersonRef(r.getResolvedBy()),
                r.getCreatedAt(),
                r.getUpdatedAt(),
                r.getResolvedAt());
    }

    private static PersonRef toPersonRef(UserEntity user) {
        return user == null ? null : new PersonRef(user.getId(), user.getFullName());
    }
}
