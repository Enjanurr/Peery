package com.peery.app.dto;

import java.util.List;

public record StudentResultsViewResponse(
        StudentResultSummaryDTO summary,
        StudentGradeResponse grade,
        List<StudentGradingReportResponse> reports,
        List<StudentSummaryResponse> teammates
) {
}
