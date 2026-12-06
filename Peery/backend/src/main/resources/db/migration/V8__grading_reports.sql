CREATE TABLE grading_reports (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    project_id          BIGINT        NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    team_id             BIGINT        REFERENCES teams (id) ON DELETE SET NULL,
    reporter_id         BIGINT        NOT NULL REFERENCES users (id),
    reported_student_id BIGINT        REFERENCES users (id),
    category            VARCHAR(40)   NOT NULL,
    description         VARCHAR(2000) NOT NULL,
    status              VARCHAR(20)   NOT NULL DEFAULT 'OPEN',
    resolution_note     VARCHAR(1000),
    resolved_by_id      BIGINT        REFERENCES users (id),
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ,
    resolved_at         TIMESTAMPTZ,
    CONSTRAINT chk_report_category CHECK (
        category IN ('UNFAIR_RATING', 'COLLUSION', 'NON_SERIOUS_GRADING', 'CONTRIBUTION_MISMATCH', 'OTHER')
    ),
    CONSTRAINT chk_report_status CHECK (
        status IN ('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED')
    ),
    CONSTRAINT chk_report_description CHECK (char_length(btrim(description)) >= 20),
    CONSTRAINT chk_report_not_self CHECK (reported_student_id IS NULL OR reported_student_id <> reporter_id)
);

CREATE INDEX idx_grading_reports_project_status ON grading_reports (project_id, status, created_at DESC);
CREATE INDEX idx_grading_reports_reporter ON grading_reports (project_id, reporter_id, created_at DESC);

ALTER TABLE grading_reports ENABLE ROW LEVEL SECURITY;
