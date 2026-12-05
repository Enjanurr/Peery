import { AlertCircle } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { COMMENT_MAX, useEvaluationForm } from '../hooks/useEvaluationForm.ts';
import type {
  Criterion,
  Evaluation,
  EvaluationFormValues,
  EvaluationWindow,
} from '../types/evaluation.ts';
import { formatDateTime } from '../utils/dates.ts';
import Button from './Button.tsx';
import Card from './Card.tsx';
import ConfirmDialog from './ConfirmDialog.tsx';
import RatingInput from './RatingInput.tsx';
import TextareaField from './TextareaField.tsx';

interface EvaluationFormProps {
  evaluateeName: string;
  criteria: Criterion[];
  initial: Evaluation | null;
  evalWindow: EvaluationWindow;
  onSubmit: (values: EvaluationFormValues) => Promise<void>;
  header?: ReactNode;
}

export default function EvaluationForm({
  evaluateeName,
  criteria,
  initial,
  evalWindow,
  onSubmit,
  header,
}: EvaluationFormProps) {
  const locked = evalWindow.state !== 'OPEN';
  const [confirmOpen, setConfirmOpen] = useState<boolean>(false);
  const [attempted, setAttempted] = useState<boolean>(false);
  const {
    scores,
    setScore,
    comment,
    setComment,
    missing,
    commentTooLong,
    canSubmit,
    error,
    submitting,
    submit,
  } = useEvaluationForm({ criteria, initial, disabled: locked, onSubmit });

  const handleConfirmedSubmit = async (): Promise<void> => {
    setConfirmOpen(false);
    await submit();
  };

  const hasClientIssues = !locked && attempted && (missing.length > 0 || commentTooLong);
  const allOneToFive =
    criteria.length > 0 && criteria.every((c) => c.minScore === 1 && c.maxScore === 5);
  const allOneToTen =
    criteria.length > 0 && criteria.every((c) => c.minScore === 1 && c.maxScore === 10);

  return (
    <>
      {hasClientIssues && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[var(--radius-card)] border border-status-danger/30 bg-status-danger-soft px-4 py-3.5 text-sm text-status-danger-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold">Your evaluation couldn't be submitted</p>
            <p className="text-[13px]">
              {missing.length > 0
                ? `Complete the ${missing.length} missing ${missing.length === 1 ? 'rating' : 'ratings'} below, then submit again.`
                : `Keep your comment within ${COMMENT_MAX.toLocaleString()} characters before submitting.`}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[var(--radius-card)] border border-status-danger/30 bg-status-danger-soft px-4 py-3.5 text-sm text-status-danger-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      <Card padding="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (locked || submitting) return;
            if (!canSubmit) {
              setAttempted(true);
              return;
            }
            setConfirmOpen(true);
          }}
          className="space-y-6"
          noValidate
        >
          {header}

          {allOneToTen && (
            <p className="text-[13px] text-text-muted">
              Rate {evaluateeName}&apos;s work on this project. 1 = Needs improvement, 5–6 = Meets
              expectations, 10 = Excellent.
            </p>
          )}
          {allOneToFive && (
            <p className="text-[13px] text-text-muted">
              Rate {evaluateeName}&apos;s work on this project. 1 = Needs improvement, 3 = Meets
              expectations, 5 = Excellent.
            </p>
          )}

          <div className="space-y-5">
            {criteria.map((criterion) => {
              const missingCriterion = !locked && attempted && scores[criterion.id] === undefined;
              return (
                <RatingInput
                  key={criterion.id}
                  label={criterion.name}
                  description={criterion.description}
                  min={criterion.minScore}
                  max={criterion.maxScore}
                  value={scores[criterion.id] ?? null}
                  disabled={locked || submitting}
                  error={missingCriterion ? 'Select a rating for this criterion.' : undefined}
                  onChange={(value) => setScore(criterion.id, value)}
                />
              );
            })}
          </div>

          <TextareaField
            id="comment"
            label="Comment"
            labelHint="(optional)"
            rows={4}
            value={comment}
            readOnly={locked}
            error={
              commentTooLong
                ? `Comment must be ${COMMENT_MAX.toLocaleString()} characters or fewer.`
                : undefined
            }
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share specific examples of how they contributed or what could improve teamwork."
            footer={
              <p
                className={`mt-1.5 text-xs tabular-nums ${
                  commentTooLong ? 'font-medium text-status-danger-ink' : 'text-text-muted'
                }`}
              >
                {comment.length.toLocaleString()} / {COMMENT_MAX.toLocaleString()} characters
              </p>
            }
          />

          <div className="space-y-4 border-t border-border-muted pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
              <span>Your identity is hidden from teammates.</span>
              {!locked && missing.length > 0 && (
                <span className="font-medium text-text-primary">
                  {missing.length}{' '}
                  {missing.length === 1 ? 'criterion still needs' : 'criteria still need'} a rating
                </span>
              )}
            </div>

            {!locked && (
              <div className="flex flex-wrap items-center justify-end gap-3">
                <Button type="submit" loading={submitting} fullWidth className="sm:w-auto sm:min-w-[180px]">
                  {initial ? 'Save changes' : 'Submit evaluation'}
                </Button>
              </div>
            )}
          </div>
        </form>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title={initial ? 'Save evaluation changes?' : 'Submit evaluation?'}
        message={`${initial ? 'Save changes to' : 'Submit'} your evaluation of ${evaluateeName}? You can edit it until ${formatDateTime(evalWindow.evalEndDate)}.`}
        confirmLabel={initial ? 'Save changes' : 'Submit evaluation'}
        busy={submitting}
        onConfirm={() => void handleConfirmedSubmit()}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}