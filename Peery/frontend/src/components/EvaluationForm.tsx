import { useState } from 'react';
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
}

export default function EvaluationForm({
  evaluateeName,
  criteria,
  initial,
  evalWindow,
  onSubmit,
}: EvaluationFormProps) {
  const locked = evalWindow.state !== 'OPEN';
  const [confirmOpen, setConfirmOpen] = useState<boolean>(false);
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

  return (
    <>
      <Card padding="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) setConfirmOpen(true);
          }}
          className="space-y-6"
          noValidate
        >
          {criteria.map((criterion) => (
            <RatingInput
              key={criterion.id}
              label={criterion.name}
              description={criterion.description}
              min={criterion.minScore}
              max={criterion.maxScore}
              value={scores[criterion.id] ?? null}
              disabled={locked || submitting}
              onChange={(value) => setScore(criterion.id, value)}
            />
          ))}

          <TextareaField
            id="comment"
            label="Comments"
            labelHint="(optional)"
            rows={4}
            value={comment}
            readOnly={locked}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Anything specific you'd like to say about their contribution?"
            footer={
              <p className={`mt-1 text-right text-xs ${commentTooLong ? 'text-rose-400' : 'text-text-muted'}`}>
                {comment.length}/{COMMENT_MAX}
              </p>
            }
          />

          {!locked && missing.length > 0 && (
            <p className="text-sm text-text-muted">
              {missing.length} {missing.length === 1 ? 'criterion still needs' : 'criteria still need'} a rating.
            </p>
          )}

          {error && (
            <p role="alert" className="rounded-[var(--radius-control)] bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
              {error}
            </p>
          )}

          {!locked && (
            <Button type="submit" disabled={!canSubmit} loading={submitting}>
              {initial ? 'Save changes' : 'Submit evaluation'}
            </Button>
          )}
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