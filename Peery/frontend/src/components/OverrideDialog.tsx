import { useEffect, useState, type FormEvent } from 'react';
import { getGradeErrorMessage } from '../utils/gradeErrors.ts';
import { formatPercentExact } from '../utils/grades.ts';
import Button from './Button.tsx';
import TextareaField from './TextareaField.tsx';

export const REASON_MIN = 10;
export const REASON_MAX = 1000;

export interface OverrideFormValues {
  overridePercent: number;
  reason: string;
}

interface OverrideDialogProps {
  mode: 'set' | 'revoke';
  studentName: string;
  computedPercent: number | null;
  currentOverride: number | null;
  onSubmit: (values: OverrideFormValues) => Promise<void>;
  onClose: () => void;
}

export default function OverrideDialog({
  mode,
  studentName,
  computedPercent,
  currentOverride,
  onSubmit,
  onClose,
}: OverrideDialogProps) {
  const initialPercent = currentOverride ?? computedPercent;
  const [percent, setPercent] = useState<string>(initialPercent === null ? '' : String(initialPercent));
  const [reason, setReason] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, submitting]);

  const trimmedReason = reason.trim();
  // Count Unicode code points to mirror backend GradeService.cleanReason / Postgres char_length().
  const reasonCodePoints = [...trimmedReason].length;
  const reasonOk = reasonCodePoints >= REASON_MIN && reasonCodePoints <= REASON_MAX;
  const parsedPercent = Number(percent);
  const percentOk =
    mode === 'revoke' ||
    (/^\d{1,3}(\.\d{1,2})?$/.test(percent.trim()) && parsedPercent >= 0 && parsedPercent <= 100);
  const canSubmit = reasonOk && percentOk && !submitting;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!canSubmit) return;
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({ overridePercent: mode === 'set' ? parsedPercent : 0, reason: trimmedReason });
      // The parent closes the dialog on success.
    } catch (err) {
      setError(getGradeErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="override-title"
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-md space-y-4 rounded-[var(--radius-card)] bg-surface-card p-5 shadow-xl"
        noValidate
      >
        <div>
          <h2 id="override-title" className="text-lg font-semibold">
            {mode === 'set' ? 'Override grade' : 'Revoke override'}: {studentName}
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            Peer-evaluation score: {formatPercentExact(computedPercent)}
            {currentOverride !== null && <> · Current override: {formatPercentExact(currentOverride)}</>}
          </p>
        </div>

        {mode === 'set' && (
          <div>
            <label htmlFor="override-percent" className="mb-1 block text-sm font-medium text-text-secondary">
              Final grade (%)
            </label>
            <input
              id="override-percent"
              inputMode="decimal"
              value={percent}
              onChange={(e) => setPercent(e.target.value)}
              autoFocus
              className="w-full rounded-[var(--radius-control)] border border-border-subtle bg-surface-base px-3 py-2 text-text-primary focus:border-brand-hover focus:outline-none focus:ring-2 focus:ring-brand-hover/40"
            />
            {!percentOk && (
              <p className="mt-1 text-xs text-rose-400">Enter a number from 0 to 100 with at most 2 decimals.</p>
            )}
          </div>
        )}

        <TextareaField
          id="override-reason"
          label="Reason"
          labelHint="(required, kept in the audit history)"
          rows={4}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          autoFocus={mode === 'revoke'}
          placeholder="Explain why this grade is being changed"
          footer={
            <p
              className={`mt-1 text-right text-xs ${
                reasonOk || reason.length === 0 ? 'text-text-muted' : 'text-rose-400'
              }`}
            >
              {reasonCodePoints}/{REASON_MIN} minimum · {reasonCodePoints}/{REASON_MAX}
            </p>
          }
        />

        <p className="text-xs text-text-muted">
          Students never see this reason. They only see that their grade was adjusted.
        </p>

        {error && (
          <p role="alert" className="rounded-[var(--radius-control)] bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={!canSubmit} loading={submitting}>
            {mode === 'set' ? 'Save override' : 'Revoke override'}
          </Button>
        </div>
      </form>
    </div>
  );
}