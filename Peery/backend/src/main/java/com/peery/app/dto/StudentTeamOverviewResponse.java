package com.peery.app.dto;

import java.time.Instant;
import java.util.List;

/** Student-facing summary of a team the caller belongs to, with full roster and no score/evaluator data. */
public record StudentTeamOverviewResponse(
        Long id,
        String name,
        Long projectId,
        String projectTitle,
        String projectDescription,
        Instant evalStartDate,
        Instant evalEndDate,
        EvaluationState evaluationState,
        List<StudentSummaryResponse> members
) {
}
