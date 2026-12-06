package com.peery.app.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.peery.app.entity.ReportCategory;
import com.peery.app.entity.ReportStatus;

import java.time.Instant;

@JsonInclude(JsonInclude.Include.ALWAYS)
public record InstructorGradingReportResponse(
        Long id,
        Long projectId,
        String teamName,
        PersonRef reporter,
        PersonRef reportedStudent,
        ReportCategory category,
        String description,
        ReportStatus status,
        String resolutionNote,
        PersonRef resolvedBy,
        Instant createdAt,
        Instant updatedAt,
        Instant resolvedAt
) {
}
