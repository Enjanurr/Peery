import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'xs' | 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'border border-brand bg-brand text-white font-semibold hover:bg-brand-hover hover:border-brand-hover disabled:border-surface-elevated disabled:bg-surface-elevated disabled:text-text-muted',
  secondary:
    'border border-border-subtle bg-surface-card text-text-primary font-semibold hover:bg-surface-base disabled:border-surface-elevated disabled:bg-surface-elevated disabled:text-text-muted',
  danger:
    'border border-status-danger bg-status-danger text-white font-semibold hover:bg-[#c92a2a] hover:border-[#c92a2a] disabled:border-surface-elevated disabled:bg-surface-elevated disabled:text-text-muted',
  ghost:
    'border border-transparent bg-transparent text-text-muted font-medium hover:bg-surface-elevated hover:text-text-primary disabled:text-text-muted/60',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'min-h-[32px] px-3 py-1 text-xs',
  sm: 'min-h-[38px] px-3.5 py-2 text-sm',
  md: 'min-h-[44px] px-4 py-2.5 text-sm',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  type = 'button',
  disabled,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-control)] transition focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
