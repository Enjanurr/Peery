import type { ReactNode, TextareaHTMLAttributes } from 'react';

interface TextareaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  labelHint?: string;
  id: string;
  error?: string;
  footer?: ReactNode;
}

export default function TextareaField({
  label,
  labelHint,
  id,
  error,
  footer,
  required,
  className = '',
  ...textareaProps
}: TextareaFieldProps) {
  const borderClass = error
    ? 'border-status-danger focus:border-status-danger focus:ring-status-danger/20'
    : 'border-border-subtle focus:border-brand focus:ring-brand/20';

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-text-primary">
        {label}
        {required && (
          <span className="ml-0.5 text-status-danger" aria-hidden="true">
            *
          </span>
        )}
        {labelHint && <span className="font-normal text-text-muted"> {labelHint}</span>}
      </label>
      <textarea
        id={id}
        name={textareaProps.name ?? id}
        required={required}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-[var(--radius-control)] border bg-surface-card px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted/70 transition focus:outline-none focus:ring-2 read-only:bg-surface-base read-only:text-text-muted disabled:bg-surface-elevated disabled:text-text-muted ${borderClass} ${className}`}
        {...textareaProps}
      />
      {error && <p className="mt-1.5 text-xs font-medium text-status-danger-ink">{error}</p>}
      {footer}
    </div>
  );
}
