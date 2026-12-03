import { useId } from 'react';

interface RatingInputProps {
  label: string;
  description?: string | null;
  min: number;
  max: number;
  value: number | null;
  disabled?: boolean;
  error?: string;
  onChange: (value: number) => void;
}

export default function RatingInput({
  label,
  description,
  min,
  max,
  value,
  disabled = false,
  error,
  onChange,
}: RatingInputProps) {
  const labelId = useId();
  const options = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const useFiveGrid = options.length <= 5;

  return (
    <div>
      <p id={labelId} className="text-sm font-semibold text-text-primary">
        {label}
        <span className="ml-0.5 text-status-danger" aria-hidden="true">
          *
        </span>
      </p>

      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className={
          useFiveGrid
            ? 'mt-2 grid grid-cols-5 gap-2'
            : 'mt-2 flex flex-wrap gap-2'
        }
      >
        {options.map((option) => {
          const selected = value === option;

          let stateClasses: string;
          if (disabled) {
            stateClasses = selected
              ? 'border-brand bg-brand-soft text-brand-ink'
              : 'border-border-muted bg-surface-elevated/70 text-text-muted';
          } else if (selected) {
            stateClasses = 'border-brand bg-brand text-white shadow-xs';
          } else if (error) {
            stateClasses =
              'border-status-danger bg-surface-card text-text-primary hover:bg-status-danger-soft/50';
          } else {
            stateClasses =
              'border-border-subtle bg-surface-card text-text-primary hover:border-brand hover:bg-brand-soft/40';
          }

          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(option)}
              className={`min-h-[44px] ${useFiveGrid ? 'w-full' : 'min-w-[44px] px-3'} cursor-pointer rounded-[var(--radius-control)] border text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:cursor-not-allowed ${stateClasses}`}
            >
              {option}
            </button>
          );
        })}
      </div>

      {error && <p className="mt-1.5 text-xs font-medium text-status-danger-ink">{error}</p>}
      {description && <p className="mt-1.5 text-xs text-text-muted">{description}</p>}
    </div>
  );
}