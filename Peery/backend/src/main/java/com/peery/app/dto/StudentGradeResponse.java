package com.peery.app.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;

/**
 * A student's own final grade. When adjusted is true, reason holds the instructor's
 * explanation for the override; computedPercent is null whenever the Phase 4 anonymity
 * threshold would hide the student's results.
 */
@JsonInclude(JsonInclude.Include.ALWAYS)
public record StudentGradeResponse(
        Long projectId,
        Double computedPercent,
        Double finalPercent,
        boolean adjusted,
        Instant adjustedAt,
        String reason
) {
}
