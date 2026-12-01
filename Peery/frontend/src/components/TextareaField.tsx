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
  className = '',
  ...textareaProps
}: TextareaFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-text-secondary">
        {label}
        {labelHint && <span className="font-normal text-text-muted"> {labelHint}</span>}
      </label>
      <textarea
        id={id}
        name={textareaProps.name ?? id}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-[var(--radius-control)] border border-border-subtle bg-surface-base px-3 py-2 text-text-primary placeholder-slate-500 focus:border-brand-hover focus:outline-none focus:ring-2 focus:ring-brand-hover/40 read-only:opacity-70 ${className}`}
        {...textareaProps}
      />
      {error && <p className="mt-1 text-sm text-rose-400">{error}</p>}
      {footer}
    </div>
  );
}
