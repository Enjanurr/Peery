import { Clock, Lock } from 'lucide-react';
import type { EvaluationWindow } from '../types/evaluation.ts';
import { formatRemaining } from '../utils/countdown.ts';
import { formatDateTime } from '../utils/dates.ts';

interface DeadlineBannerProps {
  evalWindow: EvaluationWindow;
}

export default function DeadlineBanner({ evalWindow }: DeadlineBannerProps) {
  if (evalWindow.state === 'OPEN') {
    return (
      <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-status-success/30 bg-status-success-soft px-4 py-3.5 text-sm text-status-success-ink">
        <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="space-y-0.5">
          <p className="font-semibold">
            Evaluation is open · closes in {formatRemaining(evalWindow.evalEndDate, evalWindow.serverTime)}
          </p>
          <p className="text-[13px] opacity-95">
            Deadline: {formatDateTime(evalWindow.evalEndDate)}. You can edit your evaluations until then.
          </p>
        </div>
      </div>
    );
  }

  if (evalWindow.state === 'NOT_OPEN') {
    return (
      <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border-brand bg-brand-soft px-4 py-3.5 text-sm text-brand-ink">
        <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="space-y-0.5">
          <p className="font-semibold">Evaluation hasn't opened yet</p>
          <p className="text-[13px]">
            Opens on {formatDateTime(evalWindow.evalStartDate)}. You can submit once the window opens.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-status-warning/30 bg-status-warning-soft px-4 py-3.5 text-sm text-status-warning-ink">
      <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="font-semibold">The deadline has passed</p>
        <p className="text-[13px]">
          Evaluation closed on {formatDateTime(evalWindow.evalEndDate)}. Your submissions are now read-only.
        </p>
      </div>
    </div>
  );
}