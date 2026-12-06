import { CheckCircle2 } from 'lucide-react';
import type { ReactNode } from 'react';
import PeeryBrand from './PeeryBrand.tsx';
import ThemeToggle from './ThemeToggle.tsx';

interface AuthLayoutProps {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

const DEMO_AVATARS = ['AR', 'BC', 'CS'] as const;

/** Split navy-brand / white-form shell matching Figma Account / Desktop & Mobile frames. */
export default function AuthLayout({
  title,
  eyebrow,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-surface-card lg:flex-row">
      {/* Left brand story panel (desktop split per Figma 141:20234 / 141:20320; hidden on mobile per 141:20289 / 141:20390) */}
      <aside className="hidden shrink-0 flex-col justify-start gap-12 bg-auth-navy p-14 text-white lg:flex lg:w-[44%] lg:max-w-[640px] xl:p-16">
        <PeeryBrand tone="light" />

        <p className="text-[40px] font-normal leading-[1.24] tracking-[-0.02em] text-white xl:text-[48px] xl:leading-[1.22]">
          Great teams start with honest feedback.
        </p>

        <div className="flex flex-col gap-6 rounded-[var(--radius-card)] bg-auth-navy-card p-7 xl:p-8">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              {DEMO_AVATARS.map((initials) => (
                <span
                  key={initials}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-medium text-brand-ink"
                  aria-hidden="true"
                >
                  {initials}
                </span>
              ))}
            </div>
            <p className="text-sm font-semibold text-white">A clearer picture, together.</p>
          </div>

          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-auth-navy-muted" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-white">Fair by design</p>
              <p className="text-[13px] text-auth-navy-muted">
                Structured criteria, meaningful feedback.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-auth-navy-muted" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-white">Private by default</p>
              <p className="text-[13px] text-auth-navy-muted">
                Anonymous to peers. Visible to instructors.
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right form workspace */}
      <main className="relative flex flex-1 flex-col items-center justify-start bg-surface-card px-6 py-8 sm:px-10 lg:justify-center lg:px-16 lg:py-14 xl:px-24">
        <div className="mb-4 flex w-full max-w-[480px] items-center justify-between lg:mb-0 lg:justify-end">
          <div className="lg:hidden">
            <PeeryBrand tone="dark" />
          </div>
          <div className="lg:absolute lg:right-8 lg:top-6">
            <ThemeToggle />
          </div>
        </div>

        <div className="w-full max-w-[480px] space-y-8">
          <div className="space-y-2">
            {eyebrow && (
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                {eyebrow}
              </p>
            )}
            <h1 className="text-[28px] font-bold leading-[1.25] tracking-[-0.02em] text-text-primary sm:text-[32px]">
              {title}
            </h1>
            {subtitle && <p className="text-sm text-text-muted">{subtitle}</p>}
          </div>

          {children}

          {footer && <div>{footer}</div>}
        </div>
      </main>
    </div>
  );
}
