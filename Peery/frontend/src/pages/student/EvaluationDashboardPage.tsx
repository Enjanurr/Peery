import { ArrowLeft, BarChart3, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { getEvaluationsView } from '../../api/evaluationApi.ts';
import Card from '../../components/Card.tsx';
import DeadlineBanner from '../../components/DeadlineBanner.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import ReportGradingDialog from '../../components/ReportGradingDialog.tsx';
import StudentReportsSection from '../../components/StudentReportsSection.tsx';
import TeammateCard from '../../components/TeammateCard.tsx';
import { useAsyncData } from '../../hooks/useAsyncData.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import type { StudentGradingReport } from '../../types/report.ts';
import { invalidateCache } from '../../utils/apiCache.ts';
import { parsePositiveIntParam } from '../../utils/params.ts';

function EvaluationsSkeleton() {
  return (
    <div aria-busy="true" className="mt-6 space-y-5">
      <span className="sr-only">Loading peer evaluations…</span>
      <div className="h-16 w-full animate-pulse rounded-[var(--radius-card)] bg-surface-elevated" />
      <Card padding="md" className="space-y-5">
        <div className="space-y-2">
          <div className="flex justify-between">
            <div className="h-3.5 w-32 animate-pulse rounded bg-surface-elevated" />
            <div className="h-3.5 w-10 animate-pulse rounded bg-surface-elevated" />
          </div>
          <div className="h-2 w-full animate-pulse rounded-full bg-surface-elevated" />
        </div>
        <div className="space-y-3 pt-2">
          {[0, 1, 2].map((row) => (
            <div
              key={row}
              className="h-14 w-full animate-pulse rounded-[var(--radius-control)] bg-surface-elevated"
            />
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function EvaluationDashboardPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const id = parsePositiveIntParam(projectId);
  const [reportOpen, setReportOpen] = useState<boolean>(false);

  const { data, loading, error, reload, setData } = useAsyncData(
    () => getEvaluationsView(id!),
    [id],
    {
      enabled: id !== null,
      cacheKey: id !== null ? `student:evals:${id}` : undefined,
    },
  );

  if (id === null) {
    return <Navigate to="/student/projects" replace />;
  }

  const backAction = (
    <Link
      to="/student/projects"
      className="inline-flex min-h-[40px] items-center gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-3.5 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface-base"
    >
      <ArrowLeft className="h-4 w-4 text-text-muted" aria-hidden="true" />
      My projects
    </Link>
  );

  if (loading && !data) {
    return (
      <DashboardLayout
        title="Evaluations"
        subtitle="Select a teammate to submit or review your peer evaluation."
        breadcrumb="Student workspace  /  Evaluations"
        headerAction={backAction}
      >
        <EvaluationsSkeleton />
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout
        title="Evaluations"
        subtitle="Select a teammate to submit or review your peer evaluation."
        breadcrumb="Student workspace  /  Evaluations"
        headerAction={backAction}
      >
        <ErrorAlert
          message={error || 'Could not load your evaluations.'}
          onRetry={reload}
          className="mt-6"
        />
      </DashboardLayout>
    );
  }

  const { window: evalWindow, pending, reports } = data;
  const percent =
    pending.totalCount === 0 ? 0 : Math.round((pending.completedCount / pending.totalCount) * 100);
  const pendingList = pending.teammates.filter((t) => t.status !== 'SUBMITTED');
  const completedList = pending.teammates.filter((t) => t.status === 'SUBMITTED');
  const canReport = evalWindow.state === 'OPEN' || evalWindow.state === 'CLOSED';
  const teammateOptions = pending.teammates.map((t) => ({
    id: t.evaluateeId,
    fullName: t.evaluateeName,
  }));

  const handleReportCreated = (created: StudentGradingReport): void => {
    setData((prev) => (prev ? { ...prev, reports: [created, ...prev.reports] } : prev));
    invalidateCache(`student:results:${id}`);
    invalidateCache(`instructor:reports:${id}`);
    invalidateCache('instructor:projects');
  };

  return (
    <DashboardLayout
      title={evalWindow.state === 'CLOSED' ? 'Review evaluations' : 'Evaluations'}
      subtitle={
        evalWindow.state === 'CLOSED'
          ? 'Review the peer evaluations you submitted for your teammates.'
          : 'Submit or update your confidential evaluation for each teammate.'
      }
      breadcrumb="Student workspace  /  Evaluations"
      headerAction={
        <div className="flex flex-wrap items-center gap-2">
          {backAction}
          {evalWindow.state === 'CLOSED' && (
            <Link
              to={`/student/projects/${id}/results`}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-[var(--radius-control)] border border-brand bg-brand px-3.5 py-2 text-sm font-semibold text-white transition hover:border-brand-hover hover:bg-brand-hover"
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              View results
            </Link>
          )}
        </div>
      }
    >
      {error && <ErrorAlert message={error} onRetry={reload} className="mt-6" />}

      <div className="mt-6 space-y-5">
        <DeadlineBanner evalWindow={evalWindow} />

        {/* Project Evaluations Card */}
        <Card padding="md" className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-text-muted">
                {pending.completedCount} of {pending.totalCount} submitted
              </span>
              <span className="font-semibold tabular-nums text-text-primary">{percent}%</span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-surface-elevated"
              role="progressbar"
              aria-label="Evaluation completion progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  percent === 100 && pending.totalCount > 0 ? 'bg-status-success' : 'bg-brand'
                }`}
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          {pending.teammates.length === 0 ? (
            <div className="space-y-1.5 border-t border-border-muted pt-5">
              <h2 className="text-lg font-medium text-text-primary">No teammates to evaluate yet</h2>
              <p className="text-sm text-text-muted">
                Teammates assigned to your group will appear here when ready.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {pendingList.length > 0 && (
                <section className="space-y-2">
                  <h2 className="text-lg font-normal text-text-primary">Pending</h2>
                  <ul className="divide-y divide-border-muted">
                    {pendingList.map((teammate) => (
                      <TeammateCard
                        key={teammate.evaluateeId}
                        teammate={teammate}
                        projectId={id}
                        windowState={evalWindow.state}
                      />
                    ))}
                  </ul>
                </section>
              )}

              {pendingList.length > 0 && completedList.length > 0 && (
                <div className="border-t border-border-subtle" />
              )}

              {completedList.length > 0 && (
                <section className="space-y-2">
                  <h2 className="text-lg font-normal text-text-primary">Completed</h2>
                  <ul className="divide-y divide-border-muted">
                    {completedList.map((teammate) => (
                      <TeammateCard
                        key={teammate.evaluateeId}
                        teammate={teammate}
                        projectId={id}
                        windowState={evalWindow.state}
                      />
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </Card>

        <StudentReportsSection
          reports={reports}
          canReport={canReport}
          onOpenReport={() => setReportOpen(true)}
        />

        {/* Privacy Notice */}
        <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border-brand bg-brand-soft p-4 text-[13px] text-brand-ink">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Your identity is hidden from teammates. Only your instructor can see who submitted each
            evaluation.
          </p>
        </div>
      </div>

      {reportOpen && (
        <ReportGradingDialog
          projectId={id}
          teammates={teammateOptions}
          onCreated={handleReportCreated}
          onClose={() => setReportOpen(false)}
        />
      )}
    </DashboardLayout>
  );
}
