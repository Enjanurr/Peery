import type { InputHTMLAttributes, ReactNode } from 'react';

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  id: string;
  error?: string;
  helperText?: string;
  rightAdornment?: ReactNode;
}

export default function FormField({
  label,
  id,
  error,
  helperText,
  rightAdornment,
  required,
  className = '',
  ...inputProps
}: FormFieldProps) {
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
      </label>
      <div className="relative">
        <input
          id={id}
          name={inputProps.name ?? id}
          required={required}
          aria-invalid={Boolean(error)}
          className={`min-h-[48px] w-full rounded-[var(--radius-control)] border bg-surface-card px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted/70 transition focus:outline-none focus:ring-2 disabled:bg-surface-elevated disabled:text-text-muted ${borderClass} ${rightAdornment ? 'pr-11' : ''} ${className}`}
          {...inputProps}
        />
        {rightAdornment && (
          <div className="absolute inset-y-0 right-1.5 flex items-center">{rightAdornment}</div>
        )}
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-status-danger-ink">{error}</p>}
      {!error && helperText && <p className="mt-1.5 text-xs text-text-muted">{helperText}</p>}
    </div>
  );
}