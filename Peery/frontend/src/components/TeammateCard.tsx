import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EvaluationStatus, PendingTeammate } from '../types/evaluation.ts';
import type { EvaluationState } from '../types/project.ts';
import { Badge, type BadgeTone } from './StatusBadge.tsx';

interface TeammateCardProps {
  teammate: PendingTeammate;
  projectId: number;
  windowState: EvaluationState;
}

interface CardAction {
  label: string;
  enabled: boolean;
  primary: boolean;
}

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getAction(status: EvaluationStatus, windowState: EvaluationState): CardAction {
  if (windowState === 'OPEN') {
    return status === 'SUBMITTED'
      ? { label: 'Edit', enabled: true, primary: false }
      : { label: 'Evaluate', enabled: true, primary: true };
  }
  if (status === 'SUBMITTED') {
    return { label: 'View', enabled: true, primary: false };
  }
  return windowState === 'NOT_OPEN'
    ? { label: 'Not open yet', enabled: false, primary: false }
    : { label: 'Closed', enabled: false, primary: false };
}

function getBadge(
  status: EvaluationStatus,
  windowState: EvaluationState,
): { tone: BadgeTone; label: string } {
  if (status === 'SUBMITTED') {
    return { tone: 'submitted', label: 'Submitted' };
  }
  if (windowState === 'CLOSED') {
    return { tone: 'overdue', label: 'Not submitted' };
  }
  if (windowState === 'NOT_OPEN') {
    return { tone: 'neutral', label: 'Not open' };
  }
  return { tone: 'pending', label: 'Pending' };
}

export default function TeammateCard({ teammate, projectId, windowState }: TeammateCardProps) {
  const submitted = teammate.status === 'SUBMITTED';
  const action = getAction(teammate.status, windowState);
  const badge = getBadge(teammate.status, windowState);

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-nowrap">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand-ink"
          aria-hidden="true"
        >
          {initialsOf(teammate.evaluateeName)}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold text-text-primary">
              {teammate.evaluateeName}
            </p>
            <Badge tone={badge.tone}>{badge.label}</Badge>
          </div>
          <p className="mt-0.5 text-xs text-text-muted">
            {submitted
              ? windowState === 'OPEN'
                ? 'Submitted · editable until deadline'
                : 'Submitted'
              : 'Not started'}
          </p>
        </div>
      </div>

      {action.enabled ? (
        <Link
          to={`/student/projects/${projectId}/evaluations/${teammate.evaluateeId}`}
          className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[var(--radius-control)] px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-brand/30 ${
            action.primary
              ? 'border border-brand bg-brand text-white hover:border-brand-hover hover:bg-brand-hover'
              : 'border border-border-subtle bg-surface-card text-text-primary hover:bg-surface-base'
          }`}
        >
          {action.primary && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          {action.label}
        </Link>
      ) : (
        <span className="inline-flex min-h-[40px] shrink-0 items-center rounded-[var(--radius-control)] border border-border-muted bg-surface-elevated px-3.5 py-2 text-xs font-medium text-text-muted">
          {action.label}
        </span>
      )}
    </li>
  );
}