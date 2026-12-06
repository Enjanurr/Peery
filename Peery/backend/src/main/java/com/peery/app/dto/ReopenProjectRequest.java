package com.peery.app.dto;

import jakarta.validation.constraints.NotNull;

import java.time.Instant;

public record ReopenProjectRequest(
        @NotNull(message = "Evaluation deadline is required") Instant evalEndDate
) {
}
