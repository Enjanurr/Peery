import { AlertTriangle, RotateCcw, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { localInputToIso, toLocalInputValue } from '../utils/dates.ts';
import { parseApiError } from '../utils/errors.ts';
import Button from './Button.tsx';
import DateTimeClockField from './DateTimeClockField.tsx';

interface ReopenProjectDialogProps {
  projectTitle: string;
  hasGradeOverrides: boolean;
  onSubmit: (evalEndDate: string) => Promise<void>;
  onClose: () => void;
}

function defaultFutureDeadline(): string {
  const target = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  target.setHours(23, 59, 0, 0);
  return toLocalInputValue(target.toISOString());
}

export default function ReopenProjectDialog({
  projectTitle,
  hasGradeOverrides,
  onSubmit,
  onClose,
}: ReopenProjectDialogProps) {
  const [deadline, setDeadline] = useState<string>(defaultFutureDeadline);
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, submitting]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError('');
    if (!deadline) {
      setError('Choose a new evaluation deadline.');
      return;
    }
    const iso = localInputToIso(deadline);
    if (new Date(iso) <= new Date()) {
      setError('New evaluation deadline must be in the future.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(iso);
      onClose();
    } catch (err) {
      setError(parseApiError(err).message);
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1d23]/50 px-4 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="reopen-project-title"
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-lg space-y-5 rounded-[var(--radius-card)] border border-border-subtle bg-surface-card p-6 shadow-2xl"
        noValidate
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h2
              id="reopen-project-title"
              className="text-xl font-bold tracking-[-0.01em] text-text-primary"
            >
              Reopen evaluation window
            </h2>
            <p className="truncate text-sm text-text-muted">{projectTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-text-muted transition hover:bg-surface-base hover:text-text-primary disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-text-muted">
          Extending the deadline allows students to submit or update evaluations again. Released
          results and attribution will remain hidden until the new deadline passes.
        </p>

        {hasGradeOverrides && (
          <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-status-warning/30 bg-status-warning-soft p-3.5 text-status-warning-ink">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="space-y-0.5 text-[13px]">
              <p className="font-semibold">This project already has grade overrides</p>
              <p>
                Existing override history stays intact, but active overrides and gradebook edits will
                pause while evaluations are open and resume once the new deadline closes.
              </p>
            </div>
          </div>
        )}

        <DateTimeClockField
          id="reopenEvalEndDate"
          label="New evaluation deadline"
          value={deadline}
          onChange={setDeadline}
          required
          disabled={submitting}
        />

        {error && (
          <p
            role="alert"
            className="rounded-[var(--radius-control)] border border-status-danger/30 bg-status-danger-soft px-3.5 py-2.5 text-sm text-status-danger-ink"
          >
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2.5 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reopen project
          </Button>
        </div>
      </form>
    </div>
  );
}
