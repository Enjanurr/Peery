package com.peery.app.dto;

import com.peery.app.entity.ReportStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateGradingReportRequest(
        @NotNull(message = "Status is required") ReportStatus status,
        String resolutionNote
) {
}
