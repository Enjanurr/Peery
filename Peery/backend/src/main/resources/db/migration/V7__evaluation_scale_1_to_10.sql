-- Upgrade default evaluation rating scale from 1-5 to 1-10.
ALTER TABLE criteria ALTER COLUMN max_score SET DEFAULT 10;

-- Upgrade existing unscored default 1-5 criteria while preserving legacy projects that already have scores.
UPDATE criteria c
SET max_score = 10
WHERE c.min_score = 1
  AND c.max_score = 5
  AND NOT EXISTS (
      SELECT 1
      FROM evaluation_scores es
      WHERE es.criterion_id = c.id
  );
