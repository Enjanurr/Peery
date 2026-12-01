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
  className = '',
  children,
  ...selectProps
}: SelectFieldProps) {
  const select = (
    <select
      id={id}
      name={selectProps.name ?? id}
      aria-invalid={Boolean(error)}
      className={`w-full rounded-[var(--radius-control)] border border-border-subtle bg-surface-base px-3 py-2 text-text-primary focus:border-brand-hover focus:outline-none focus:ring-2 focus:ring-brand-hover/40 disabled:opacity-50 ${className}`}
      {...selectProps}
    >
      {children}
    </select>
  );

  if (!label) {
    return (
      <>
        {select}
        {error && <p className="mt-1 text-sm text-rose-400">{error}</p>}
      </>
    );
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-text-secondary">
        {label}
      </label>
      {select}
      {error && <p className="mt-1 text-sm text-rose-400">{error}</p>}
    </div>
  );
}
