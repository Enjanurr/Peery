import { ShieldCheck, X } from 'lucide-react';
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
  const reasonInvalid = reason.length > 0 && !reasonOk;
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
      className="fixed inset-0 z-50 flex justify-end bg-text-primary/40"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="override-title"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex h-full w-full max-w-[480px] flex-col overflow-y-auto bg-surface-card shadow-xl"
        noValidate
      >
        <div className="flex items-start justify-between gap-3 border-b border-border-muted px-6 py-5">
          <div className="min-w-0">
            <h2 id="override-title" className="truncate text-xl font-semibold text-text-primary">
              {mode === 'set' ? 'Override grade' : 'Revoke override'}
            </h2>
            <p className="mt-0.5 truncate text-sm text-text-muted">{studentName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-text-muted transition hover:bg-surface-base hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 px-6 py-5">
          <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border-brand bg-brand-soft p-4 text-brand-ink">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">
                {mode === 'set' ? 'Shared with student' : 'Instructor audit record'}
              </p>
              <p className="text-[13px]">
                {mode === 'set'
                  ? 'The student will see this reason alongside their adjusted grade. Avoid naming specific teammates so peer anonymity stays protected.'
                  : 'Revoking restores the peer-computed score and removes the adjustment reason from the student\u2019s view. This revocation note stays in the audit history.'}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-text-muted">Peer-evaluation score</dt>
              <dd className="mt-0.5 text-2xl font-normal tabular-nums text-text-primary">
                {formatPercentExact(computedPercent)}
              </dd>
            </div>
            {currentOverride !== null && (
              <div>
                <dt className="text-xs text-text-muted">Current override</dt>
                <dd className="mt-0.5 text-2xl font-normal tabular-nums text-text-primary">
                  {formatPercentExact(currentOverride)}
                </dd>
              </div>
            )}
          </dl>

          {mode === 'set' && (
            <div>
              <label htmlFor="override-percent" className="mb-1.5 block text-sm font-semibold text-text-primary">
                Final grade (%)
              </label>
              <input
                id="override-percent"
                inputMode="decimal"
                value={percent}
                onChange={(e) => setPercent(e.target.value)}
                autoFocus
                aria-invalid={!percentOk}
                className={`min-h-[48px] w-full rounded-[var(--radius-control)] border bg-surface-card px-3.5 py-2.5 text-sm text-text-primary transition focus:outline-none focus:ring-2 ${
                  percentOk
                    ? 'border-border-subtle focus:border-brand focus:ring-brand/20'
                    : 'border-status-danger focus:border-status-danger focus:ring-status-danger/20'
                }`}
              />
              {!percentOk && (
                <p className="mt-1.5 text-xs font-medium text-status-danger-ink">
                  Enter a number from 0 to 100 with at most 2 decimals.
                </p>
              )}
            </div>
          )}

          <TextareaField
            id="override-reason"
            label="Reason"
            labelHint={
              mode === 'set'
                ? '(required, shown to the student and kept in audit history)'
                : '(required, kept in the audit history)'
            }
            rows={5}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            autoFocus={mode === 'revoke'}
            error={
              reasonInvalid
                ? reasonCodePoints < REASON_MIN
                  ? `Reason must be at least ${REASON_MIN} characters.`
                  : `Reason must be at most ${REASON_MAX} characters.`
                : undefined
            }
            placeholder="Explain why this grade is being changed"
            footer={
              <p
                className={`mt-1.5 text-right text-xs tabular-nums ${
                  reasonInvalid ? 'text-status-danger-ink' : 'text-text-muted'
                }`}
              >
                {reasonCodePoints} / {REASON_MAX} characters · minimum {REASON_MIN}
              </p>
            }
          />

          {error && (
            <p
              role="alert"
              className="rounded-[var(--radius-control)] border border-status-danger/30 bg-status-danger-soft px-3.5 py-2.5 text-sm text-status-danger-ink"
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex gap-3 border-t border-border-muted px-6 py-4">
          <Button variant="secondary" onClick={onClose} disabled={submitting} className="flex-1">
            Cancel
          </Button>
          <Button
            type="submit"
            variant={mode === 'revoke' ? 'danger' : 'primary'}
            disabled={!canSubmit}
            loading={submitting}
            className="flex-1"
          >
            {mode === 'set' ? 'Save override' : 'Revoke override'}
          </Button>
        </div>
      </form>
    </div>
  );
}
