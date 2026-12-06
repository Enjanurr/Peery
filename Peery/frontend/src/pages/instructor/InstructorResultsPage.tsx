import { ChevronDown, Clock, ShieldCheck } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { getProjectResults } from '../../api/resultsApi.ts';
import Card from '../../components/Card.tsx';
import CommentList from '../../components/CommentList.tsx';
import CriterionBreakdown from '../../components/CriterionBreakdown.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import ProjectTabs from '../../components/ProjectTabs.tsx';
import { useAsyncData } from '../../hooks/useAsyncData.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import type { TeamResults } from '../../types/results.ts';
import { formatDateTime } from '../../utils/dates.ts';
import { parsePositiveIntParam } from '../../utils/params.ts';
import { formatPercent, formatScore } from '../../utils/scores.ts';

function TeamSection({ team }: { team: TeamResults }) {
  const percent =
    team.expectedCount === 0 ? 0 : Math.round((team.submittedCount / team.expectedCount) * 100);

  return (
    <Card as="section" padding="md" className="space-y-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-medium text-text-primary">{team.teamName}</h2>
          <p className="text-xs text-text-muted">
            {team.submittedCount} of {team.expectedCount} evaluations submitted ·{' '}
            <span className="font-semibold tabular-nums text-text-primary">{percent}%</span>
          </p>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-surface-elevated"
          role="progressbar"
          aria-label={`${team.teamName} completion`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              percent === 100 && team.expectedCount > 0 ? 'bg-status-success' : 'bg-brand'
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <ul className="space-y-2.5">
        {team.members.map((member) => (
          <li key={member.studentId}>
            <details className="group rounded-[var(--radius-control)] border border-border-subtle bg-surface-card">
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-4 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-text-muted transition group-open:rotate-180"
                    aria-hidden="true"
                  />
                  {member.fullName}
                </span>
                <span className="text-xs text-text-muted">
                  received {member.receivedCount}/{member.expectedCount} · gave {member.givenCount}/
                  {member.expectedCount} · avg{' '}
                  <span className="font-semibold text-text-primary">
                    {formatScore(member.overallAverage)}
                  </span>{' '}
                  ({formatPercent(member.overallPercent)})
                </span>
              </summary>

              <div className="space-y-5 border-t border-border-muted bg-surface-base px-4 py-4">
                <CriterionBreakdown criteria={member.criteria} />
                <CommentList comments={member.comments} />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ResultsSkeleton() {
  return (
    <div aria-busy="true" className="mt-6 space-y-5">
      <span className="sr-only">Loading results…</span>
      <div className="h-14 w-full animate-pulse rounded-[var(--radius-card)] bg-surface-elevated" />
      {[0, 1].map((idx) => (
        <Card key={idx} padding="md" className="space-y-4">
          <div className="h-5 w-40 animate-pulse rounded bg-surface-elevated" />
          <div className="h-2 w-full animate-pulse rounded-full bg-surface-elevated" />
          <div className="h-12 w-full animate-pulse rounded bg-surface-elevated" />
          <div className="h-12 w-full animate-pulse rounded bg-surface-elevated" />
        </Card>
      ))}
    </div>
  );
}

export default function InstructorResultsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const id = parsePositiveIntParam(projectId);

  const { data, loading, error, reload } = useAsyncData(() => getProjectResults(id!), [id], {
    enabled: id !== null,
    cacheKey: id !== null ? `instructor:results:${id}` : undefined,
  });

  if (id === null) {
    return <Navigate to="/instructor/projects" replace />;
  }

  const crumb = 'Instructor workspace  /  Results';

  if (loading && !data) {
    return (
      <DashboardLayout title="Results" breadcrumb={crumb}>
        <ProjectTabs projectId={id} active="results" />
        <ResultsSkeleton />
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout title="Results" breadcrumb={crumb}>
        <ProjectTabs projectId={id} active="results" />
        <ErrorAlert
          message={error || 'Could not load the results.'}
          onRetry={reload}
          className="mt-6"
        />
      </DashboardLayout>
    );
  }

  const closed = data.evaluationState === 'CLOSED';

  return (
    <DashboardLayout
      title="Results"
      subtitle={`${data.projectTitle} · Due ${formatDateTime(data.evalEndDate)}`}
      breadcrumb={crumb}
      headerAction={
        closed ? (
          <Link
            to={`/instructor/projects/${id}/grades`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] border border-brand bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:border-brand-hover hover:bg-brand-hover"
          >
            Review scores
          </Link>
        ) : undefined
      }
    >
      <ProjectTabs projectId={id} active="results" />

      {error && <ErrorAlert message={error} onRetry={reload} className="mt-6" />}

      <div
        className={`mt-6 flex items-start gap-3 rounded-[var(--radius-card)] border p-4 text-sm ${
          closed
            ? 'border-status-success/30 bg-status-success-soft text-status-success-ink'
            : 'border-status-warning/30 bg-status-warning-soft text-status-warning-ink'
        }`}
      >
        {closed ? (
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        ) : (
          <Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        )}
        <div className="space-y-0.5">
          <p className="font-semibold">{closed ? 'Evaluation closed' : 'Provisional scores'}</p>
          <p className="text-[13px]">
            {closed
              ? `Closed on ${formatDateTime(data.evalEndDate)}. Students can now see their own results; anyone with too few responses sees nothing.`
              : 'Evaluation has not closed yet. These figures are provisional and students cannot see their results.'}
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        {data.teams.length === 0 ? (
          <Card padding="lg" className="space-y-1.5">
            <h2 className="text-xl font-normal text-text-primary">No results yet</h2>
            <p className="text-sm text-text-muted">This project has no teams with members yet.</p>
          </Card>
        ) : (
          data.teams.map((team) => <TeamSection key={team.teamId} team={team} />)
        )}
      </div>
    </DashboardLayout>
  );
}
