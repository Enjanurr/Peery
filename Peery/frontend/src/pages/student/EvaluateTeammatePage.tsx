import { ArrowLeft, Calendar, Clock, Lock, ShieldCheck } from 'lucide-react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import Card from '../../components/Card.tsx';
import DeadlineBanner from '../../components/DeadlineBanner.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import EvaluationForm from '../../components/EvaluationForm.tsx';
import StatusBadge, { Badge, type BadgeTone } from '../../components/StatusBadge.tsx';
import { useEvaluateTeammate } from '../../hooks/useEvaluateTeammate.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import type { EvaluationFormValues } from '../../types/evaluation.ts';
import { formatRemaining } from '../../utils/countdown.ts';
import { formatDateTime } from '../../utils/dates.ts';
import { parsePositiveIntParam } from '../../utils/params.ts';

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function EvaluateSkeleton() {
  return (
    <div aria-busy="true" className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <span className="sr-only">Loading evaluation form…</span>
      <div className="space-y-5">
        <div className="h-16 w-full animate-pulse rounded-[var(--radius-card)] bg-surface-elevated" />
        <Card padding="md" className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-full bg-surface-elevated" />
            <div className="space-y-1.5">
              <div className="h-5 w-36 animate-pulse rounded bg-surface-elevated" />
              <div className="h-3.5 w-28 animate-pulse rounded bg-surface-elevated" />
            </div>
          </div>
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="space-y-2">
              <div className="h-4 w-32 animate-pulse rounded bg-surface-elevated" />
              <div className="grid grid-cols-5 gap-2">
                {[0, 1, 2, 3, 4].map((cell) => (
                  <div
                    key={cell}
                    className="h-11 animate-pulse rounded-[var(--radius-control)] bg-surface-elevated"
                  />
                ))}
              </div>
            </div>
          ))}
        </Card>
      </div>
      <Card padding="md" className="space-y-3">
        <div className="h-6 w-28 animate-pulse rounded-full bg-surface-elevated" />
        <div className="h-5 w-36 animate-pulse rounded bg-surface-elevated" />
        <div className="h-4 w-full animate-pulse rounded bg-surface-elevated" />
      </Card>
    </div>
  );
}

export default function EvaluateTeammatePage() {
  const params = useParams<{ projectId: string; evaluateeId: string }>();
  const projectId = parsePositiveIntParam(params.projectId);
  const evaluateeId = parsePositiveIntParam(params.evaluateeId);
  const navigate = useNavigate();

  const { data, loading, error, reload, saveEvaluation } = useEvaluateTeammate(
    projectId,
    evaluateeId,
  );

  if (projectId === null || evaluateeId === null) {
    return <Navigate to="/student/projects" replace />;
  }

  const dashboardPath = `/student/projects/${projectId}/evaluations`;
  const backAction = (
    <Link
      to={dashboardPath}
      className="inline-flex min-h-[40px] items-center gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-3.5 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface-base"
    >
      <ArrowLeft className="h-4 w-4 text-text-muted" aria-hidden="true" />
      All teammates
    </Link>
  );

  if (loading && !data) {
    return (
      <DashboardLayout
        title="Evaluate your teammate"
        breadcrumb="Student workspace  /  Evaluations"
        headerAction={backAction}
      >
        <EvaluateSkeleton />
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout
        title="Evaluate your teammate"
        breadcrumb="Student workspace  /  Evaluations"
        headerAction={backAction}
      >
        <ErrorAlert
          message={error || 'Could not load this evaluation.'}
          onRetry={reload}
          className="mt-6"
        />
      </DashboardLayout>
    );
  }

  const { evalWindow, criteria, teammate, evaluation } = data;

  if (!teammate) {
    return (
      <DashboardLayout
        title="Evaluate your teammate"
        breadcrumb="Student workspace  /  Evaluations"
        headerAction={backAction}
      >
        <div
          role="alert"
          className="mt-6 rounded-[var(--radius-card)] border border-status-danger/30 bg-status-danger-soft px-4 py-3.5 text-sm text-status-danger-ink"
        >
          That person is not on your team, so you can&apos;t evaluate them.
        </div>
      </DashboardLayout>
    );
  }

  const handleSubmit = async (values: EvaluationFormValues): Promise<void> => {
    await saveEvaluation(values);
    navigate(dashboardPath);
  };

  let statusBadge: { tone: BadgeTone; label: string };
  if (evaluation) {
    statusBadge = { tone: 'submitted', label: 'Submitted' };
  } else if (evalWindow.state === 'CLOSED') {
    statusBadge = { tone: 'overdue', label: 'Closed' };
  } else if (evalWindow.state === 'NOT_OPEN') {
    statusBadge = { tone: 'neutral', label: 'Not open' };
  } else {
    statusBadge = { tone: 'pending', label: 'Pending' };
  }

  const teammateHeader = (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-muted pb-4">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand-ink"
          aria-hidden="true"
        >
          {initialsOf(teammate.evaluateeName)}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-xl font-normal text-text-primary">
            {teammate.evaluateeName}
          </h2>
          <p className="text-xs text-text-muted">
            {evaluation
              ? `Submitted ${formatDateTime(evaluation.updatedAt ?? evaluation.submittedAt)}`
              : 'Not yet submitted'}
          </p>
        </div>
      </div>
      <Badge tone={statusBadge.tone}>{statusBadge.label}</Badge>
    </div>
  );

  const isClosed = evalWindow.state === 'CLOSED';

  return (
    <DashboardLayout
      title={isClosed ? 'Review evaluation' : 'Evaluate your teammate'}
      subtitle={
        isClosed
          ? `Your submitted peer evaluation for ${teammate.evaluateeName}`
          : `Confidential peer feedback for ${teammate.evaluateeName}`
      }
      breadcrumb="Student workspace  /  Evaluations"
      headerAction={backAction}
    >
      {error && <ErrorAlert message={error} onRetry={reload} className="mt-6" />}

      {/* 2-Column Layout matching Figma 141:20637 / 141:21235 */}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-5">
          {evalWindow.state === 'OPEN' ? (
            <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border-brand bg-brand-soft p-4 text-brand-ink">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">Your identity is hidden from teammates.</p>
                <p className="text-[13px]">
                  Only your instructor can see who submitted each evaluation.
                </p>
              </div>
            </div>
          ) : (
            <DeadlineBanner evalWindow={evalWindow} />
          )}

          <EvaluationForm
            key={evaluation?.id ?? 'new'}
            evaluateeName={teammate.evaluateeName}
            criteria={criteria}
            initial={evaluation}
            evalWindow={evalWindow}
            onSubmit={handleSubmit}
            header={teammateHeader}
          />
        </div>

        {/* Right-hand Deadline Guidance Card (Figma 141:20789) */}
        <aside className="space-y-4">
          <Card padding="md" className="space-y-4">
            <StatusBadge start={evalWindow.evalStartDate} end={evalWindow.evalEndDate} />

            <div className="space-y-1">
              <h3 className="text-lg font-normal text-text-primary">
                {evalWindow.state === 'NOT_OPEN'
                  ? 'Opens soon'
                  : evalWindow.state === 'CLOSED'
                    ? 'Deadline passed'
                    : 'Submission deadline'}
              </h3>
              <p className="flex items-center gap-1.5 text-sm font-medium text-text-primary">
                <Calendar className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
                <span>
                  {formatDateTime(
                    evalWindow.state === 'NOT_OPEN'
                      ? evalWindow.evalStartDate
                      : evalWindow.evalEndDate,
                  )}
                </span>
              </p>
              {evalWindow.state === 'OPEN' && (
                <p className="flex items-center gap-1.5 text-xs font-semibold text-brand">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Closes in {formatRemaining(evalWindow.evalEndDate, evalWindow.serverTime)}
                  </span>
                </p>
              )}
            </div>

            <p className="border-t border-border-muted pt-3 text-[13px] leading-relaxed text-text-muted">
              {evalWindow.state === 'OPEN' ? (
                'You can update your scores and comment anytime before the deadline closes.'
              ) : evalWindow.state === 'NOT_OPEN' ? (
                'Ratings unlock automatically when the evaluation window opens.'
              ) : (
                <span className="inline-flex items-start gap-1.5">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>This window is closed and your submission is read-only.</span>
                </span>
              )}
            </p>
          </Card>
        </aside>
      </div>
    </DashboardLayout>
  );
}