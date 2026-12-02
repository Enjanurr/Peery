import { ArrowLeft, Clock } from 'lucide-react';
import { Fragment } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import Button from '../../components/Button.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import OverrideDialog from '../../components/OverrideDialog.tsx';
import OverrideHistoryPanel from '../../components/OverrideHistoryPanel.tsx';
import { useGradebook } from '../../hooks/useGradebook.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import { formatPercentExact } from '../../utils/grades.ts';
import { parsePositiveIntParam } from '../../utils/params.ts';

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

  const back = (
    <Link
      to={`/instructor/projects/${id}/results`}
      className="mt-2 inline-flex items-center gap-1 text-sm text-text-muted hover:text-text-secondary"
    >
      <ArrowLeft className="h-4 w-4" />
      Results
    </Link>
  );

  if (loading && !data) {
    return (
      <DashboardLayout title="Grades">
        {back}
        <p className="mt-4 text-text-muted">Loading…</p>
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout title="Grades">
        {back}
        <ErrorAlert message={error || 'Could not load the gradebook.'} onRetry={reload} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={`Grades: ${data.projectTitle}`}>
      {back}

      {error && <ErrorAlert message={error} onRetry={reload} />}

      {!closed && (
        <div className="mt-4 flex items-start gap-2 rounded-[var(--radius-card)] bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Evaluation has not closed yet. These grades are provisional and overrides are locked until the
            deadline passes.
          </p>
        </div>
      )}

      {data.rows.length === 0 ? (
        <p className="mt-4 text-text-muted">This project has no students on teams yet.</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-[var(--radius-card)] bg-surface-card">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="text-text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Student</th>
                <th className="px-4 py-3 font-medium">Team</th>
                <th className="px-4 py-3 font-medium">Peer score</th>
                <th className="px-4 py-3 font-medium">Final grade</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <Fragment key={row.studentId}>
                  <tr className="border-t border-border-subtle">
                    <td className="px-4 py-3 font-medium text-text-primary">{row.fullName}</td>
                    <td className="px-4 py-3 text-text-secondary">{row.teamName}</td>
                    <td className="px-4 py-3 tabular-nums text-text-secondary">
                      {formatPercentExact(row.computedPercent)}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <span className="font-medium text-text-primary">
                        {formatPercentExact(row.finalPercent)}
                      </span>
                      {row.overridden && (
                        <span className="ml-2 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-300">
                          Overridden
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1">
                        <Button
                          size="xs"
                          onClick={() => openDialog('set', row)}
                          disabled={!closed}
                        >
                          Override
                        </Button>
                        {row.overridden && (
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() => openDialog('revoke', row)}
                            disabled={!closed}
                          >
                            Revoke
                          </Button>
                        )}
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => toggleHistory(row.studentId)}
                        >
                          {historyFor === row.studentId ? 'Hide history' : 'History'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                  {historyFor === row.studentId && (
                    <tr className="border-t border-border-subtle bg-surface-base">
                      <td colSpan={5} className="px-4 py-3">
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