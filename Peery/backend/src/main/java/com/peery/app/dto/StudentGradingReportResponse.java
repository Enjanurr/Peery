package com.peery.app.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.peery.app.entity.ReportCategory;
import com.peery.app.entity.ReportStatus;

import java.time.Instant;

@JsonInclude(JsonInclude.Include.ALWAYS)
public record StudentGradingReportResponse(
        Long id,
        Long projectId,
        PersonRef reportedStudent,
        ReportCategory category,
        String description,
        ReportStatus status,
        String resolutionNote,
        Instant createdAt,
        Instant updatedAt,
        Instant resolvedAt
) {
}
