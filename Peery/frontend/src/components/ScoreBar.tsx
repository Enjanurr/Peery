import { formatScore } from '../utils/scores.ts';

interface ScoreBarProps {
  label: string;
  average: number | null;
  max: number;
}

export default function ScoreBar({ label, average, max }: ScoreBarProps) {
  const percent =
    average === null || max <= 0 ? 0 : Math.min(100, Math.max(0, (average / max) * 100));

  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-text-primary">{label}</span>
        <span className="tabular-nums text-text-muted">
          <strong className="font-semibold text-text-primary">{formatScore(average)}</strong> / {max}
        </span>
      </div>
      <div
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-elevated"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
      >
        <div
          className="h-full rounded-full bg-brand transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}