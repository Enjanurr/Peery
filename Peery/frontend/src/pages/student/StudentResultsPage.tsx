import { ArrowLeft, ArrowRight, CheckCircle2, EyeOff, Flag, Lock, MessageSquare } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { getEvaluationWindow } from '../../api/evaluationApi.ts';
import { getResultsView } from '../../api/resultsApi.ts';
import Button from '../../components/Button.tsx';
import Card from '../../components/Card.tsx';
import CommentList from '../../components/CommentList.tsx';
import CriterionBreakdown from '../../components/CriterionBreakdown.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import ReportGradingDialog from '../../components/ReportGradingDialog.tsx';
import { Badge } from '../../components/StatusBadge.tsx';
import StudentReportsSection from '../../components/StudentReportsSection.tsx';
import { useAsyncData } from '../../hooks/useAsyncData.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import type { EvaluationWindow } from '../../types/evaluation.ts';
import type { StudentGradingReport } from '../../types/report.ts';
import type { StudentResultsView } from '../../types/results.ts';
import { invalidateCache } from '../../utils/apiCache.ts';
import { formatDateTime } from '../../utils/dates.ts';
import { formatPercentExact } from '../../utils/grades.ts';
import { parsePositiveIntParam } from '../../utils/params.ts';
import { isResultsLocked } from '../../utils/resultsErrors.ts';
import { formatPercent, formatScore } from '../../utils/scores.ts';

type LoadState =
  | { kind: 'ready'; view: StudentResultsView }
  | { kind: 'locked'; evalWindow: EvaluationWindow };

/** A 422 RESULTS_NOT_AVAILABLE is an expected state, not an error: show the window instead. */
async function loadResults(projectId: number): Promise<LoadState> {
  try {
    const view = await getResultsView(projectId);
    return { kind: 'ready', view };
  } catch (err) {
    if (isResultsLocked(err)) {
      return { kind: 'locked', evalWindow: await getEvaluationWindow(projectId) };
    }
    throw err;
  }
}

function lockedMessage(evalWindow: EvaluationWindow): string {
  if (evalWindow.state === 'NOT_OPEN') {
    return `Evaluation opens on ${formatDateTime(evalWindow.evalStartDate)}. Results are released after it closes on ${formatDateTime(evalWindow.evalEndDate)}.`;
  }
  return `Results are released after the evaluation deadline on ${formatDateTime(evalWindow.evalEndDate)}.`;
}

function ResultsSkeleton() {
  return (
    <div aria-busy="true" className="mt-6 space-y-6">
      <span className="sr-only">Loading your results…</span>
      <div className="h-16 w-full animate-pulse rounded-[var(--radius-card)] bg-surface-elevated" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <Card key={idx} padding="md" className="min-h-[132px] space-y-3">
            <div className="h-3.5 w-28 animate-pulse rounded bg-surface-elevated" />
            <div className="h-8 w-24 animate-pulse rounded bg-surface-elevated" />
            <div className="h-3 w-36 animate-pulse rounded bg-surface-elevated" />
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Card padding="md" className="space-y-4">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="space-y-2">
              <div className="h-4 w-32 animate-pulse rounded bg-surface-elevated" />
              <div className="h-2.5 w-full animate-pulse rounded-full bg-surface-elevated" />
            </div>
          ))}
        </Card>
        <div className="space-y-3">
          {[0, 1].map((card) => (
            <Card key={card} padding="md" className="space-y-3">
              <div className="h-4 w-36 animate-pulse rounded bg-surface-elevated" />
              <div className="h-12 w-full animate-pulse rounded bg-surface-elevated" />
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function StudentResultsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const id = parsePositiveIntParam(projectId);
  const [reportOpen, setReportOpen] = useState<boolean>(false);

  const { data, loading, error, reload, setData } = useAsyncData(() => loadResults(id!), [id], {
    enabled: id !== null,
    cacheKey: id !== null ? `student:results:${id}` : undefined,
  });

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
        title="My results"
        breadcrumb="Student workspace  /  My results"
        headerAction={backAction}
      >
        <ResultsSkeleton />
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout
        title="My results"
        breadcrumb="Student workspace  /  My results"
        headerAction={backAction}
      >
        <ErrorAlert
          message={error || 'Could not load your results.'}
          onRetry={reload}
          className="mt-6"
        />
      </DashboardLayout>
    );
  }

  if (data.kind === 'locked') {
    return (
      <DashboardLayout
        title="My results"
        subtitle="Results become available once the evaluation window closes."
        breadcrumb="Student workspace  /  My results"
        headerAction={backAction}
      >
        {error && <ErrorAlert message={error} onRetry={reload} className="mt-6" />}
        <Card padding="lg" className="mt-6 flex flex-col items-start gap-4">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1.5">
            <h2 className="text-xl font-medium text-text-primary">Results aren&apos;t released yet</h2>
            <p className="max-w-xl text-sm leading-relaxed text-text-muted">
              {lockedMessage(data.evalWindow)}
            </p>
          </div>
          <Link
            to={`/student/projects/${id}/evaluations`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] border border-brand bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:border-brand-hover hover:bg-brand-hover"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            Go to evaluations
          </Link>
        </Card>
      </DashboardLayout>
    );
  }

  const { summary, grade, reports, teammates } = data.view;
  const visible = summary.visibility === 'AVAILABLE';
  const uniformMax =
    summary.criteria.length > 0 &&
    summary.criteria.every((c) => c.maxScore === summary.criteria[0].maxScore)
      ? summary.criteria[0].maxScore
      : null;

  const handleReportCreated = (created: StudentGradingReport): void => {
    setData((prev) => {
      if (!prev || prev.kind !== 'ready') return prev;
      return {
        ...prev,
        view: {
          ...prev.view,
          reports: [created, ...prev.view.reports],
        },
      };
    });
    invalidateCache(`student:evals:${id}`);
    invalidateCache(`instructor:reports:${id}`);
    invalidateCache('instructor:projects');
  };

  return (
    <DashboardLayout
      title="Your teamwork, in perspective."
      subtitle={`${summary.projectTitle} · Team ${summary.teamName}`}
      breadcrumb="Student workspace  /  My results"
      headerAction={
        <div className="flex flex-wrap items-center gap-2">
          {backAction}
          <Button variant="secondary" onClick={() => setReportOpen(true)}>
            <Flag className="h-4 w-4" aria-hidden="true" />
            Report grading concern
          </Button>
        </div>
      }
    >
      {error && <ErrorAlert message={error} onRetry={reload} className="mt-6" />}

      <div className="mt-6 space-y-6">
        {/* Released Banner */}
        <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-status-success/30 bg-status-success-soft p-4 text-status-success-ink">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="text-sm font-semibold">
              Results released {formatDateTime(summary.resultsReleasedAt)}
            </p>
            <p className="text-[13px]">
              Your peer evaluation summary is ready to review. Teammate identities remain private.
            </p>
          </div>
        </div>

        {/* KPI Stat Cards */}
        {(grade.finalPercent !== null || visible) && (
          <section aria-label="Score summary" className="grid gap-4 sm:grid-cols-3">
            {grade.finalPercent !== null && (
              <Card padding="md" className="flex min-h-[144px] flex-col justify-between gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13px] text-text-muted">Final grade</p>
                  {grade.adjusted && <Badge tone="pending">Adjusted</Badge>}
                </div>
                <p className="text-[32px] font-normal leading-tight tabular-nums text-text-primary">
                  {formatPercentExact(grade.finalPercent)}
                </p>
                <p className="text-xs text-text-muted">
                  {grade.adjusted && grade.computedPercent !== null
                    ? `Adjusted by your instructor · Peer score ${formatPercentExact(grade.computedPercent)}`
                    : grade.adjusted
                      ? 'Adjusted by your instructor'
                      : 'Computed from peer evaluations'}
                </p>
              </Card>
            )}

            {visible && (
              <>
                <Card padding="md" className="flex min-h-[144px] flex-col justify-between gap-2">
                  <p className="text-[13px] text-text-muted">Overall peer average</p>
                  <p className="text-[32px] font-normal leading-tight tabular-nums text-text-primary">
                    {formatScore(summary.overallAverage)}
                    {uniformMax !== null && (
                      <span className="text-xl text-text-muted"> / {uniformMax}</span>
                    )}
                  </p>
                  <p className="text-xs text-text-muted">
                    {formatPercent(summary.overallPercent)} of maximum rubric score
                  </p>
                </Card>

                <Card padding="md" className="flex min-h-[144px] flex-col justify-between gap-2">
                  <p className="text-[13px] text-text-muted">Feedback received</p>
                  <p className="text-[32px] font-normal leading-tight tabular-nums text-text-primary">
                    {summary.responseCount ?? 0}
                  </p>
                  <p className="text-xs text-text-muted">Anonymous teammate evaluations</p>
                </Card>
              </>
            )}
          </section>
        )}

        {/* Instructor Override Reason */}
        {grade.adjusted && grade.reason && (
          <Card
            as="section"
            padding="md"
            className="flex items-start gap-3 border-border-brand bg-brand-soft text-brand-ink"
          >
            <MessageSquare className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-semibold">
                Instructor adjustment reason
                {grade.adjustedAt ? ` · ${formatDateTime(grade.adjustedAt)}` : ''}
              </p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{grade.reason}</p>
            </div>
          </Card>
        )}

        {/* Anonymity Withheld State (< 2 responses) */}
        {!visible ? (
          <Card padding="lg" className="flex items-start gap-3.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
              <EyeOff className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-medium text-text-primary">
                Detailed peer feedback is withheld
              </h2>
              <p className="text-sm leading-relaxed text-text-muted">{summary.message}</p>
            </div>
          </Card>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
            <Card padding="md" className="space-y-5">
              <div className="space-y-0.5">
                <h2 className="text-lg font-medium text-text-primary">Ratings by criterion</h2>
                <p className="text-sm text-text-muted">
                  Average peer scores across rubric criteria
                  {uniformMax !== null ? ` · Scale of 1–${uniformMax}` : ''}
                </p>
              </div>
              <CriterionBreakdown criteria={summary.criteria} />
            </Card>

            <section>
              <CommentList comments={summary.comments} heading="What your teammates shared" />
            </section>
          </div>
        )}

        <StudentReportsSection
          reports={reports}
          canReport
          onOpenReport={() => setReportOpen(true)}
        />
      </div>

      {reportOpen && (
        <ReportGradingDialog
          projectId={id}
          teammates={teammates}
          onCreated={handleReportCreated}
          onClose={() => setReportOpen(false)}
        />
      )}
    </DashboardLayout>
  );
}
