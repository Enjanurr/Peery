import { Calendar } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { formatDateTime } from '../utils/dates.ts';
import StatusBadge from './StatusBadge.tsx';

interface ProjectCardProps {
  title: string;
  description: string | null;
  evalStartDate: string;
  evalEndDate: string;
  /** When set, the whole card links there. */
  to?: string;
  children?: ReactNode;
}

export default function ProjectCard({
  title,
  description,
  evalStartDate,
  evalEndDate,
  to,
  children,
}: ProjectCardProps) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-semibold leading-snug text-text-primary">{title}</h3>
        <StatusBadge start={evalStartDate} end={evalEndDate} />
      </div>
      {description && <p className="mt-1.5 line-clamp-2 text-sm text-text-muted">{description}</p>}
      <p className="mt-3 flex items-center gap-1.5 text-xs text-text-muted">
        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          {formatDateTime(evalStartDate)} → {formatDateTime(evalEndDate)}
        </span>
      </p>
      {children && (
        <div className="mt-4 border-t border-border-muted pt-4 text-sm text-text-primary">
          {children}
        </div>
      )}
    </>
  );

  const base =
    'block rounded-[var(--radius-card)] border border-border-subtle bg-surface-card p-5 sm:p-6';

  return to ? (
    <Link
      to={to}
      className={`${base} transition hover:border-brand/50 hover:shadow-xs focus:outline-none focus:ring-2 focus:ring-brand/30`}
    >
      {content}
    </Link>
  ) : (
    <div className={base}>{content}</div>
  );
}