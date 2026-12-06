package com.peery.app.controller;

import com.peery.app.dto.InstructorGradingReportResponse;
import com.peery.app.dto.UpdateGradingReportRequest;
import com.peery.app.service.GradingReportService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Instructor-only grading concern review endpoints. */
@RestController
@RequestMapping("/api/instructor")
public class InstructorReportController {

    private final GradingReportService reportService;

    public InstructorReportController(GradingReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/projects/{projectId}/reports")
    public List<InstructorGradingReportResponse> list(@PathVariable("projectId") Long projectId,
                                                      Authentication authentication) {
        return reportService.listForProject(authentication.getName(), projectId);
    }

    @PatchMapping("/projects/{projectId}/reports/{reportId}")
    public InstructorGradingReportResponse update(@PathVariable("projectId") Long projectId,
                                                  @PathVariable("reportId") Long reportId,
                                                  @Valid @RequestBody UpdateGradingReportRequest request,
                                                  Authentication authentication) {
        return reportService.updateStatus(authentication.getName(), projectId, reportId, request);
    }
}
