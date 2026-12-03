import type { ReactNode } from 'react';
import type { EvaluationState } from '../types/project.ts';
import { getEvaluationState } from '../utils/dates.ts';

export type BadgeTone = 'pending' | 'submitted' | 'overdue' | 'finalized' | 'released' | 'neutral';

const TONE_CLASSES: Record<BadgeTone, string> = {
  pending: 'bg-status-warning-soft text-status-warning-ink',
  submitted: 'bg-status-success-soft text-status-success-ink',
  overdue: 'bg-status-danger-soft text-status-danger-ink',
  finalized: 'bg-brand-soft text-brand-ink',
  released: 'bg-status-success-soft text-status-success-ink',
  neutral: 'bg-surface-elevated text-text-muted',
};

interface BadgeProps {
  tone: BadgeTone;
  children: ReactNode;
  className?: string;
}

/** Contrast-safe semantic pill matching Figma `Kit / Status badges`. */
export function Badge({ tone, children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold leading-none ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

interface StatusBadgeProps {
  start: string;
  end: string;
}

const STATE_TONE: Record<EvaluationState, BadgeTone> = {
  NOT_OPEN: 'pending',
  OPEN: 'submitted',
  CLOSED: 'overdue',
};

const STATE_LABEL: Record<EvaluationState, string> = {
  NOT_OPEN: 'Not open yet',
  OPEN: 'Evaluation open',
  CLOSED: 'Closed',
};

export default function StatusBadge({ start, end }: StatusBadgeProps) {
  const state = getEvaluationState(start, end);
  return <Badge tone={STATE_TONE[state]}>{STATE_LABEL[state]}</Badge>;
}