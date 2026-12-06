import { Flag, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { createGradingReport } from '../api/reportApi.ts';
import {
  REPORT_CATEGORY_OPTIONS,
  type ReportCategory,
  type StudentGradingReport,
} from '../types/report.ts';
import { parseApiError } from '../utils/errors.ts';
import Button from './Button.tsx';
import SelectField from './SelectField.tsx';
import TextareaField from './TextareaField.tsx';

const DESCRIPTION_MIN = 20;
const DESCRIPTION_MAX = 2000;

export interface ReportTeammateOption {
  id: number;
  fullName: string;
}

interface ReportGradingDialogProps {
  projectId: number;
  teammates: ReportTeammateOption[];
  onCreated: (report: StudentGradingReport) => void;
  onClose: () => void;
}

export default function ReportGradingDialog({
  projectId,
  teammates,
  onCreated,
  onClose,
}: ReportGradingDialogProps) {
  const [category, setCategory] = useState<ReportCategory>('UNFAIR_RATING');
  const [reportedStudentId, setReportedStudentId] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, submitting]);

  const trimmed = description.trim();
  const codePoints = [...trimmed].length;
  const descriptionOk = codePoints >= DESCRIPTION_MIN && codePoints <= DESCRIPTION_MAX;
  const descriptionInvalid = description.length > 0 && !descriptionOk;
  const canSubmit = descriptionOk && !submitting;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!canSubmit) return;
    setError('');
    setSubmitting(true);
    try {
      const created = await createGradingReport(projectId, {
        category,
        reportedStudentId: reportedStudentId ? Number(reportedStudentId) : null,
        description: trimmed,
      });
      onCreated(created);
      onClose();
    } catch (err) {
      setError(parseApiError(err).message);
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
        aria-labelledby="report-grading-title"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex h-full w-full max-w-[480px] flex-col overflow-y-auto bg-surface-card shadow-xl"
        noValidate
      >
        <div className="flex items-start justify-between gap-3 border-b border-border-muted px-6 py-5">
          <div className="min-w-0">
            <h2 id="report-grading-title" className="text-xl font-semibold text-text-primary">
              Report grading concern
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              Flag suspected unfair, retaliatory, or improper peer grading for instructor review.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-text-muted transition hover:bg-surface-base hover:text-text-primary disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 px-6 py-5">
          <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border-brand bg-brand-soft p-4 text-brand-ink">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">Sent privately to your instructor</p>
              <p className="text-[13px]">
                Only your instructor can read this report. Your teammates are never notified.
              </p>
            </div>
          </div>

          <SelectField
            id="report-category"
            label="What kind of issue are you reporting?"
            value={category}
            onChange={(e) => setCategory(e.target.value as ReportCategory)}
            disabled={submitting}
            required
          >
            {REPORT_CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectField>

          <SelectField
            id="report-teammate"
            label="Suspected teammate (optional)"
            value={reportedStudentId}
            onChange={(e) => setReportedStudentId(e.target.value)}
            disabled={submitting}
          >
            <option value="">Not sure / whole team</option>
            {teammates.map((mate) => (
              <option key={mate.id} value={String(mate.id)}>
                {mate.fullName}
              </option>
            ))}
          </SelectField>

          <TextareaField
            id="report-description"
            label="Details"
            labelHint="(required)"
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={submitting}
            error={
              descriptionInvalid
                ? codePoints < DESCRIPTION_MIN
                  ? `Please write at least ${DESCRIPTION_MIN} characters.`
                  : `Details must be at most ${DESCRIPTION_MAX} characters.`
                : undefined
            }
            placeholder="Describe what happened, why you suspect unfair or improper grading, and any context that will help your instructor investigate."
            footer={
              <p
                className={`mt-1.5 text-right text-xs tabular-nums ${
                  descriptionInvalid ? 'text-status-danger-ink' : 'text-text-muted'
                }`}
              >
                {codePoints} / {DESCRIPTION_MAX} characters · minimum {DESCRIPTION_MIN}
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
          <Button type="submit" disabled={!canSubmit} loading={submitting} className="flex-1">
            <Flag className="h-4 w-4" aria-hidden="true" />
            Submit report
          </Button>
        </div>
      </form>
    </div>
  );
}
