import { GraduationCap } from 'lucide-react';
import type { ReactNode } from 'react';

interface AuthLayoutProps {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Shared centered shell for public authentication and password-recovery flows. */
export default function AuthLayout({ title, children, footer }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-base px-4 py-8">
      <div className="w-full max-w-sm rounded-[var(--radius-card)] bg-surface-card p-6 shadow-lg">
        <div className="mb-6 flex items-center gap-2">
          <GraduationCap className="h-6 w-6 shrink-0 text-brand-accent" aria-hidden="true" />
          <h1 className="text-xl font-semibold text-text-primary">{title}</h1>
        </div>
        {children}
        {footer && <div className="mt-4">{footer}</div>}
      </div>
    </div>
  );
}
