package com.peery.app.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateEvaluationRequest(
        @NotNull(message = "projectId is required")
        Long projectId,

        @NotNull(message = "evaluateeId is required")
        Long evaluateeId,

        @NotEmpty(message = "At least one score is required")
        List<@NotNull(message = "Score entry must not be null") @Valid ScoreInput> scores,

        @Size(max = 1000, message = "Comment must be at most 1000 characters")
        String comment
) {
}