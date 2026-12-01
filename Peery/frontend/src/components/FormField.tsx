import type { InputHTMLAttributes } from 'react';

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  id: string;
  error?: string;
}

export default function FormField({ label, id, error, className = '', ...inputProps }: FormFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-text-secondary">
        {label}
      </label>
      <input
        id={id}
        name={id}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-[var(--radius-control)] border border-border-subtle bg-surface-base px-3 py-2 text-text-primary placeholder-slate-500 focus:border-brand-hover focus:outline-none focus:ring-2 focus:ring-brand-hover/40 ${className}`}
        {...inputProps}
      />
      {error && <p className="mt-1 text-sm text-rose-400">{error}</p>}
    </div>
  );
}