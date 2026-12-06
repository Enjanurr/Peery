import { Monitor, Moon, Sun } from 'lucide-react';
import type { ThemePreference } from '../context/ThemeContext.tsx';
import { useTheme } from '../hooks/useTheme.ts';

const OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: string;
  icon: typeof Sun;
}> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'dark', label: 'Dark', icon: Moon },
];

const NEXT_ORDER: Record<ThemePreference, ThemePreference> = {
  light: 'dark',
  dark: 'system',
  system: 'light',
};

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const currentOption = OPTIONS.find((o) => o.value === theme) ?? OPTIONS[1];
  const CurrentIcon = currentOption.icon;

  return (
    <>
      {/* Compact single-button cycle on very small phones */}
      <button
        type="button"
        onClick={() => setTheme(NEXT_ORDER[theme])}
        title={`Theme: ${currentOption.label} (click to switch)`}
        aria-label={`Theme: ${currentOption.label}. Switch theme`}
        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[var(--radius-control)] border border-border-subtle bg-surface-card text-text-muted transition hover:bg-surface-elevated hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30 sm:hidden"
      >
        <CurrentIcon className="h-4 w-4" aria-hidden="true" />
      </button>

      {/* Full Light / System / Dark segmented control on sm+ */}
      <div
        role="radiogroup"
        aria-label="Color theme"
        className="hidden items-center gap-0.5 rounded-[var(--radius-control)] border border-border-subtle bg-surface-base p-0.5 sm:inline-flex"
      >
        {OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = theme === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(opt.value)}
              title={`${opt.label} theme`}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-control)-4px)] px-2.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-brand/30 ${
                active
                  ? 'bg-surface-card text-text-primary shadow-xs'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
