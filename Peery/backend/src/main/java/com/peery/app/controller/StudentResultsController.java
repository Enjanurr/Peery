package com.peery.app.controller;

import com.peery.app.dto.StudentGradeResponse;
import com.peery.app.dto.StudentGradingReportResponse;
import com.peery.app.dto.StudentResultSummaryDTO;
import com.peery.app.dto.StudentResultsViewResponse;
import com.peery.app.dto.StudentSummaryResponse;
import com.peery.app.repository.TeamMemberRepository;
import com.peery.app.service.GradeService;
import com.peery.app.service.GradingReportService;
import com.peery.app.service.ResultsService;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Student-only. There is intentionally no way to ask for someone else's results. */
@RestController
@RequestMapping("/api/student")
public class StudentResultsController {

    private final ResultsService resultsService;
    private final GradeService gradeService;
    private final GradingReportService reportService;
    private final TeamMemberRepository teamMemberRepository;

    public StudentResultsController(ResultsService resultsService,
                                    GradeService gradeService,
                                    GradingReportService reportService,
                                    TeamMemberRepository teamMemberRepository) {
        this.resultsService = resultsService;
        this.gradeService = gradeService;
        this.reportService = reportService;
        this.teamMemberRepository = teamMemberRepository;
    }

    @GetMapping("/projects/{projectId}/results")
    public StudentResultSummaryDTO myResults(@PathVariable("projectId") Long projectId,
                                             Authentication authentication) {
        return resultsService.getStudentSummary(authentication.getName(), projectId);
    }

    @GetMapping("/projects/{projectId}/results-view")
    @Transactional(readOnly = true)
    public StudentResultsViewResponse myResultsView(@PathVariable("projectId") Long projectId,
                                                    Authentication authentication) {
        ResultsService.StudentSummaryContext ctx =
                resultsService.getStudentSummaryContext(authentication.getName(), projectId);
        StudentGradeResponse grade = gradeService.buildStudentGrade(projectId, ctx.studentId(), ctx.summary());
        List<StudentGradingReportResponse> reports = reportService.listMineForStudent(projectId, ctx.studentId());
        List<StudentSummaryResponse> teammates = teamMemberRepository.findByTeamIdWithStudent(ctx.teamId()).stream()
                .filter(m -> !m.getStudent().getId().equals(ctx.studentId()))
                .map(m -> StudentSummaryResponse.from(m.getStudent()))
                .toList();
        return new StudentResultsViewResponse(ctx.summary(), grade, reports, teammates);
    }
}
