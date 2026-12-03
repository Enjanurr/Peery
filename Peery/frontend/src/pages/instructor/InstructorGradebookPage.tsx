import { CheckCircle2, Clock } from 'lucide-react';
import { Fragment } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import Button from '../../components/Button.tsx';
import Card from '../../components/Card.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import OverrideDialog from '../../components/OverrideDialog.tsx';
import OverrideHistoryPanel from '../../components/OverrideHistoryPanel.tsx';
import ProjectTabs from '../../components/ProjectTabs.tsx';
import { Badge } from '../../components/StatusBadge.tsx';
import { useGradebook } from '../../hooks/useGradebook.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import { formatPercentExact } from '../../utils/grades.ts';
import { parsePositiveIntParam } from '../../utils/params.ts';

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function GradebookSkeleton() {
  return (
    <div aria-busy="true" className="mt-6 space-y-5">
      <span className="sr-only">Loading gradebook…</span>
      <Card padding="md" className="space-y-3">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="h-12 w-full animate-pulse rounded bg-surface-elevated" />
        ))}
      </Card>
    </div>
  );
}

export default function InstructorGradebookPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const id = parsePositiveIntParam(projectId);

  const {
    data,
    loading,
    error,
    reload,
    closed,
    dialog,
    openDialog,
    closeDialog,
    historyFor,
    historyVersion,
    toggleHistory,
    submitOverride,
  } = useGradebook(id);

  if (id === null) {
    return <Navigate to="/instructor/projects" replace />;
  }

  const crumb = 'Instructor workspace  /  Score review';

  if (loading && !data) {
    return (
      <DashboardLayout title="Review with confidence." breadcrumb={crumb}>
        <ProjectTabs projectId={id} active="grades" />
        <GradebookSkeleton />
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout title="Review with confidence." breadcrumb={crumb}>
        <ProjectTabs projectId={id} active="grades" />
        <ErrorAlert
          message={error || 'Could not load the gradebook.'}
          onRetry={reload}
          className="mt-6"
        />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Review with confidence."
      subtitle={data.projectTitle}
      breadcrumb={crumb}
    >
      <ProjectTabs projectId={id} active="grades" />

      {error && <ErrorAlert message={error} onRetry={reload} className="mt-6" />}

      {closed ? (
        <div className="mt-6 flex items-start gap-3 rounded-[var(--radius-card)] border border-status-success/30 bg-status-success-soft p-4 text-status-success-ink">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="text-sm font-semibold">Evaluation closed</p>
            <p className="text-[13px]">
              Results are visible to students. You can now override or revoke a final grade; every
              change is kept in the audit history.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-6 flex items-start gap-3 rounded-[var(--radius-card)] border border-status-warning/30 bg-status-warning-soft p-4 text-status-warning-ink">
          <Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="text-sm font-semibold">Provisional grades</p>
            <p className="text-[13px]">
              Evaluation has not closed yet. These grades are provisional and overrides are locked
              until the deadline passes.
            </p>
          </div>
        </div>
      )}

      {data.rows.length === 0 ? (
        <Card padding="lg" className="mt-6 space-y-1.5">
          <h2 className="text-xl font-normal text-text-primary">No students yet</h2>
          <p className="text-sm text-text-muted">This project has no students on teams yet.</p>
        </Card>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-[var(--radius-card)] border border-border-subtle bg-surface-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-surface-base text-xs uppercase tracking-wide text-text-muted">
              <tr>
                <th scope="col" className="px-5 py-3.5 font-semibold">
                  Student
                </th>
                <th scope="col" className="px-5 py-3.5 font-semibold">
                  Team
                </th>
                <th scope="col" className="px-5 py-3.5 font-semibold">
                  Peer score
                </th>
                <th scope="col" className="px-5 py-3.5 font-semibold">
                  Final grade
                </th>
                <th scope="col" className="px-5 py-3.5 text-right font-semibold">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <Fragment key={row.studentId}>
                  <tr className="border-t border-border-subtle">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand-ink"
                          aria-hidden="true"
                        >
                          {initialsOf(row.fullName)}
                        </span>
                        <span className="font-semibold text-text-primary">{row.fullName}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-text-muted">{row.teamName}</td>
                    <td className="px-5 py-3.5 tabular-nums text-text-muted">
                      {formatPercentExact(row.computedPercent)}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">
                      <span className="font-semibold text-text-primary">
                        {formatPercentExact(row.finalPercent)}
                      </span>
                      {row.overridden && (
                        <Badge tone="pending" className="ml-2">
                          Overridden
                        </Badge>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          size="sm"
                          onClick={() => openDialog('set', row)}
                          disabled={!closed}
                        >
                          Override
                        </Button>
                        {row.overridden && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => openDialog('revoke', row)}
                            disabled={!closed}
                          >
                            Revoke
                          </Button>
                        )}
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => toggleHistory(row.studentId)}
                        >
                          {historyFor === row.studentId ? 'Hide history' : 'History'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                  {historyFor === row.studentId && (
                    <tr className="border-t border-border-subtle bg-surface-base">
                      <td colSpan={5} className="px-5 py-4">
                        <OverrideHistoryPanel
                          projectId={id}
                          studentId={row.studentId}
                          version={historyVersion}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialog && (
        <OverrideDialog
          mode={dialog.mode}
          studentName={dialog.row.fullName}
          computedPercent={dialog.row.computedPercent}
          currentOverride={dialog.row.overridePercent}
          onSubmit={submitOverride}
          onClose={closeDialog}
        />
      )}
    </DashboardLayout>
  );
}
