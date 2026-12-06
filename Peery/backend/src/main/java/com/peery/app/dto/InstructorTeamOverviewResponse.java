package com.peery.app.dto;

import java.time.Instant;
import java.util.List;

/** Instructor-facing summary of a team alongside its parent project details and roster. */
public record InstructorTeamOverviewResponse(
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
