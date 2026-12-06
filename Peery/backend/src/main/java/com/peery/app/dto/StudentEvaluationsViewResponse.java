package com.peery.app.dto;

import java.util.List;

public record StudentEvaluationsViewResponse(
        EvaluationWindowResponse window,
        PendingEvaluationsResponse pending,
        List<StudentGradingReportResponse> reports
) {
}
