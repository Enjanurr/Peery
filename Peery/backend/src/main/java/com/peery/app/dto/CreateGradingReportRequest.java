package com.peery.app.dto;

import com.peery.app.entity.ReportCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateGradingReportRequest(
        Long reportedStudentId,
        @NotNull(message = "Category is required") ReportCategory category,
        @NotBlank(message = "Description is required") String description
) {
}
