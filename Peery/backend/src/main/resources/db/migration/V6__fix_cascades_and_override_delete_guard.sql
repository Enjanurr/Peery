-- M-1: Cascade project -> criteria deletes through evaluation_scores so deleting
-- a project with submitted evaluations does not fail with FK violation (SQLSTATE 23503).
DO $$
DECLARE
    fk_name text;
BEGIN
    FOR fk_name IN
        SELECT c.conname
        FROM pg_constraint c
        JOIN pg_attribute a
          ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
        WHERE c.conrelid = 'evaluation_scores'::regclass
          AND c.contype = 'f'
          AND a.attname = 'criterion_id'
    LOOP
        EXECUTE format('ALTER TABLE evaluation_scores DROP CONSTRAINT %I', fk_name);
    END LOOP;
END $$;

ALTER TABLE evaluation_scores
    ADD CONSTRAINT fk_evaluation_scores_criterion
    FOREIGN KEY (criterion_id) REFERENCES criteria (id) ON DELETE CASCADE;

-- M-2: Enforce append-only on grade_overrides against direct DELETE statements.
-- Cascaded deletes triggered by deleting the parent project are allowed because
-- PostgreSQL deletes the parent projects row before firing ON DELETE CASCADE.
CREATE FUNCTION prevent_grade_override_delete() RETURNS trigger AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM projects WHERE id = OLD.project_id) THEN
        RAISE EXCEPTION 'grade_overrides is append-only';
    END IF;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_grade_overrides_no_delete
    BEFORE DELETE ON grade_overrides
    FOR EACH ROW EXECUTE FUNCTION prevent_grade_override_delete();
