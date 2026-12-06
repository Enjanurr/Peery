import { AlertTriangle } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { Project, ProjectPayload } from '../types/project.ts';
import { getEvaluationState, localInputToIso, toLocalInputValue } from '../utils/dates.ts';
import { parseApiError } from '../utils/errors.ts';
import Button from './Button.tsx';
import DateTimeClockField from './DateTimeClockField.tsx';
import FormField from './FormField.tsx';
import TextareaField from './TextareaField.tsx';

interface ProjectFormProps {
  initial?: Pick<Project, 'title' | 'description' | 'evalStartDate' | 'evalEndDate'>;
  hasGradeOverrides?: boolean;
  submitLabel: string;
  /** Throw to show an error in the form; resolve to signal success. */
  onSubmit: (payload: ProjectPayload) => Promise<void>;
  onCancel?: () => void;
}

interface FormState {
  title: string;
  description: string;
  evalStartDate: string;
  evalEndDate: string;
}

type FieldErrors = Record<string, string>;

export default function ProjectForm({
  initial,
  hasGradeOverrides = false,
  submitLabel,
  onSubmit,
  onCancel,
}: ProjectFormProps) {
  const [form, setForm] = useState<FormState>(() => ({
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    evalStartDate: initial ? toLocalInputValue(initial.evalStartDate) : '',
    evalEndDate: initial ? toLocalInputValue(initial.evalEndDate) : '',
  }));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!form.title.trim()) errors.title = 'Title is required';
    else if (form.title.trim().length > 150) errors.title = 'Title must be at most 150 characters';
    if (!form.evalStartDate) errors.evalStartDate = 'Start date is required';
    if (!form.evalEndDate) errors.evalEndDate = 'Deadline is required';
    if (
      form.evalStartDate &&
      form.evalEndDate &&
      new Date(form.evalEndDate) <= new Date(form.evalStartDate)
    ) {
      errors.evalEndDate = 'Deadline must be after the start date';
    }
    return errors;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError('');

    const clientErrors = validate();
    setFieldErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        evalStartDate: localInputToIso(form.evalStartDate),
        evalEndDate: localInputToIso(form.evalEndDate),
      });
    } catch (err) {
      const parsed = parseApiError(err);
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5" noValidate>
      <FormField
        label="Project title"
        id="title"
        value={form.title}
        onChange={handleChange}
        error={fieldErrors.title}
        maxLength={150}
        required
      />

      <TextareaField
        label="Description"
        id="description"
        rows={3}
        value={form.description}
        onChange={handleChange}
        error={fieldErrors.description}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <DateTimeClockField
          label="Evaluation opens"
          id="evalStartDate"
          value={form.evalStartDate}
          onChange={(next) => setForm((prev) => ({ ...prev, evalStartDate: next }))}
          error={fieldErrors.evalStartDate}
          required
        />
        <DateTimeClockField
          label="Evaluation deadline"
          id="evalEndDate"
          value={form.evalEndDate}
          onChange={(next) => setForm((prev) => ({ ...prev, evalEndDate: next }))}
          error={fieldErrors.evalEndDate}
          required
        />
      </div>

      <p className="text-xs text-text-muted">
        Times use your local time zone. Evaluations lock automatically after the deadline, and results
        become visible to students at that point.
      </p>

      {hasGradeOverrides &&
        initial &&
        getEvaluationState(initial.evalStartDate, initial.evalEndDate) === 'CLOSED' &&
        form.evalEndDate &&
        new Date(localInputToIso(form.evalEndDate)) > new Date() && (
          <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-status-warning/30 bg-status-warning-soft p-3.5 text-status-warning-ink">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="text-[13px]">
              Reopening a project that already has grade overrides keeps its audit history intact,
              pauses active overrides while evaluations are open, and resumes them once the new
              deadline closes.
            </p>
          </div>
        )}

      {error && (
        <p
          role="alert"
          className="rounded-[var(--radius-control)] border border-status-danger/30 bg-status-danger-soft px-3.5 py-2.5 text-sm text-status-danger-ink"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}