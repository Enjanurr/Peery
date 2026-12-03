import { getOverrideHistory } from '../api/gradeApi.ts';
import { useAsyncData } from '../hooks/useAsyncData.ts';
import { formatDateTime } from '../utils/dates.ts';
import { formatPercentExact } from '../utils/grades.ts';
import ErrorAlert from './ErrorAlert.tsx';
import { Badge } from './StatusBadge.tsx';

interface OverrideHistoryPanelProps {
  projectId: number;
  studentId: number;
  /** Bump this to reload the history after a change. */
  version: number;
}

export default function OverrideHistoryPanel({ projectId, studentId, version }: OverrideHistoryPanelProps) {
  const { data, loading, error, reload } = useAsyncData(
    () => getOverrideHistory(projectId, studentId),
    [projectId, studentId, version],
  );

  if (loading && !data) {
    return (
      <div aria-busy="true" className="space-y-2">
        <span className="sr-only">Loading history…</span>
        <div className="h-16 w-full animate-pulse rounded-[var(--radius-control)] bg-surface-elevated" />
      </div>
    );
  }
  if (error && !data) return <ErrorAlert message={error} onRetry={reload} className="" />;
  if (!data || data.length === 0) {
    return (
      <div className="space-y-2">
        {error && <ErrorAlert message={error} onRetry={reload} className="" />}
        <p className="text-sm text-text-muted">No overrides have been made for this student.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {error && <ErrorAlert message={error} onRetry={reload} className="" />}
      <ul className="space-y-2">
        {data.map((entry) => (
          <li
            key={entry.id}
            className="rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-4 py-3 text-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-semibold text-text-primary">
                <Badge tone={entry.action === 'SET' ? 'finalized' : 'neutral'}>
                  {entry.action === 'SET' ? 'Set' : 'Revoked'}
                </Badge>
                {entry.action === 'SET'
                  ? `Set to ${formatPercentExact(entry.overridePercent)}`
                  : 'Override revoked'}
              </span>
              <span className="text-xs text-text-muted">
                {entry.instructorName} · {formatDateTime(entry.createdAt)}
              </span>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-text-primary">{entry.reason}</p>
            <p className="mt-1.5 text-xs text-text-muted">
              Peer-evaluation score at the time: {formatPercentExact(entry.computedPercent)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
