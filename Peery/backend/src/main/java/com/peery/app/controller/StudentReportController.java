package com.peery.app.controller;

import com.peery.app.dto.CreateGradingReportRequest;
import com.peery.app.dto.StudentGradingReportResponse;
import com.peery.app.service.GradingReportService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Student-only grading concern reporting endpoints. */
@RestController
@RequestMapping("/api/student")
public class StudentReportController {

    private final GradingReportService reportService;

    public StudentReportController(GradingReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/projects/{projectId}/reports")
    public List<StudentGradingReportResponse> listMine(@PathVariable("projectId") Long projectId,
                                                       Authentication authentication) {
        return reportService.listMine(authentication.getName(), projectId);
    }

    @PostMapping("/projects/{projectId}/reports")
    public ResponseEntity<StudentGradingReportResponse> create(@PathVariable("projectId") Long projectId,
                                                               @Valid @RequestBody CreateGradingReportRequest request,
                                                               Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reportService.create(authentication.getName(), projectId, request));
    }
}
