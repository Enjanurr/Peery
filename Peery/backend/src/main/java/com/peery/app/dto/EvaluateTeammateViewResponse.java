package com.peery.app.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

@JsonInclude(JsonInclude.Include.ALWAYS)
public record EvaluateTeammateViewResponse(
        EvaluationWindowResponse window,
        List<CriterionResponse> criteria,
        PendingTeammateResponse teammate,
        EvaluationResponse evaluation
) {
}
