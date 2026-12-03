import type { ReactNode, SelectHTMLAttributes } from 'react';

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  id?: string;
  error?: string;
  children: ReactNode;
}

export default function SelectField({
  label,
  id,
  error,
  required,
  className = '',
  children,
  ...selectProps
}: SelectFieldProps) {
  const borderClass = error
    ? 'border-status-danger focus:border-status-danger focus:ring-status-danger/20'
    : 'border-border-subtle focus:border-brand focus:ring-brand/20';

  const select = (
    <select
      id={id}
      name={selectProps.name ?? id}
      required={required}
      aria-invalid={Boolean(error)}
      className={`min-h-[44px] w-full rounded-[var(--radius-control)] border bg-surface-card px-3.5 py-2 text-sm text-text-primary transition focus:outline-none focus:ring-2 disabled:bg-surface-elevated disabled:text-text-muted ${borderClass} ${className}`}
      {...selectProps}
    >
      {children}
    </select>
  );

  if (!label) {
    return (
      <>
        {select}
        {error && <p className="mt-1.5 text-xs font-medium text-status-danger-ink">{error}</p>}
      </>
    );
  }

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
      {select}
      {error && <p className="mt-1.5 text-xs font-medium text-status-danger-ink">{error}</p>}
    </div>
  );
}
