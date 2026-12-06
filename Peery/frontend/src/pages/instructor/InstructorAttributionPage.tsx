import { Lock, Search, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { getAttribution } from '../../api/gradeApi.ts';
import Card from '../../components/Card.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import ProjectTabs from '../../components/ProjectTabs.tsx';
import { useAsyncData } from '../../hooks/useAsyncData.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import type { AttributedEvaluation, AttributionResponse } from '../../types/grades.ts';
import { formatDateTime } from '../../utils/dates.ts';
import { isAttributionLocked } from '../../utils/gradeErrors.ts';
import { parsePositiveIntParam } from '../../utils/params.ts';

type LoadState = { kind: 'ready'; attribution: AttributionResponse } | { kind: 'locked' };

/** A 422 ATTRIBUTION_NOT_AVAILABLE is an expected state, not an error. */
async function loadAttribution(projectId: number): Promise<LoadState> {
  try {
    return { kind: 'ready', attribution: await getAttribution(projectId) };
  } catch (err) {
    if (isAttributionLocked(err)) return { kind: 'locked' };
    throw err;
  }
}

function EvaluationCard({ evaluation }: { evaluation: AttributedEvaluation }) {
  return (
    <li className="rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-4 py-3.5">
      <p className="text-sm font-semibold text-text-primary">
        {evaluation.evaluator.fullName} <span className="text-text-muted">→</span>{' '}
        {evaluation.evaluatee.fullName}
      </p>

      <ul className="mt-2.5 flex flex-wrap gap-2">
        {evaluation.scores.map((score) => (
          <li
            key={score.criterionId}
            className="rounded-full bg-surface-base px-3 py-1 text-xs text-text-muted"
          >
            {score.criterionName}{' '}
            <span className="font-semibold text-text-primary">{score.score}</span>
          </li>
        ))}
      </ul>

      <p className="mt-2.5 whitespace-pre-wrap text-sm text-text-primary">
        {evaluation.comment ?? <span className="italic text-text-muted">No comment</span>}
      </p>

      <p className="mt-2 text-xs text-text-muted">
        Submitted {formatDateTime(evaluation.submittedAt)}
        {evaluation.updatedAt && <> · edited {formatDateTime(evaluation.updatedAt)}</>}
      </p>
    </li>
  );
}

function AttributionSkeleton() {
  return (
    <div aria-busy="true" className="mt-6 space-y-5">
      <span className="sr-only">Loading attribution…</span>
      <div className="h-14 w-full animate-pulse rounded-[var(--radius-card)] bg-surface-elevated" />
      <Card padding="md" className="space-y-3">
        <div className="h-5 w-40 animate-pulse rounded bg-surface-elevated" />
        <div className="h-20 w-full animate-pulse rounded bg-surface-elevated" />
        <div className="h-20 w-full animate-pulse rounded bg-surface-elevated" />
      </Card>
    </div>
  );
}

export default function InstructorAttributionPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [searchParams] = useSearchParams();
  const id = parsePositiveIntParam(projectId);

  const { data, loading, error, reload } = useAsyncData(() => loadAttribution(id!), [id], {
    enabled: id !== null,
    cacheKey: id !== null ? `instructor:attribution:${id}` : undefined,
  });
  const [filter, setFilter] = useState<string>(() => searchParams.get('q') ?? '');

  if (id === null) {
    return <Navigate to="/instructor/projects" replace />;
  }

  const crumb = 'Instructor workspace  /  Attribution';

  if (loading && !data) {
    return (
      <DashboardLayout title="Attribution" breadcrumb={crumb}>
        <ProjectTabs projectId={id} active="attribution" />
        <AttributionSkeleton />
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout title="Attribution" breadcrumb={crumb}>
        <ProjectTabs projectId={id} active="attribution" />
        <ErrorAlert
          message={error || 'Could not load attribution.'}
          onRetry={reload}
          className="mt-6"
        />
      </DashboardLayout>
    );
  }

  if (data.kind === 'locked') {
    return (
      <DashboardLayout
        title="Attribution"
        subtitle="Who rated whom is revealed after the evaluation deadline."
        breadcrumb={crumb}
      >
        <ProjectTabs projectId={id} active="attribution" />
        {error && <ErrorAlert message={error} onRetry={reload} className="mt-6" />}
        <Card padding="lg" className="mt-6 flex flex-col items-start gap-4">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1.5">
            <h2 className="text-xl font-medium text-text-primary">Attribution is locked</h2>
            <p className="max-w-xl text-sm leading-relaxed text-text-muted">
              Who rated whom is revealed only after the evaluation deadline has passed.
            </p>
          </div>
        </Card>
      </DashboardLayout>
    );
  }

  const { attribution } = data;
  const needle = filter.trim().toLowerCase();
  const visible = attribution.evaluations.filter(
    (e) =>
      needle === '' ||
      e.evaluator.fullName.toLowerCase().includes(needle) ||
      e.evaluatee.fullName.toLowerCase().includes(needle),
  );

  const byTeam = new Map<string, AttributedEvaluation[]>();
  for (const evaluation of visible) {
    const list = byTeam.get(evaluation.teamName) ?? [];
    list.push(evaluation);
    byTeam.set(evaluation.teamName, list);
  }

  return (
    <DashboardLayout
      title="Attribution"
      subtitle={attribution.projectTitle}
      breadcrumb={crumb}
    >
      <ProjectTabs projectId={id} active="attribution" />

      {error && <ErrorAlert message={error} onRetry={reload} className="mt-6" />}

      <div className="mt-6 flex items-start gap-3 rounded-[var(--radius-card)] border border-status-warning/30 bg-status-warning-soft p-4 text-status-warning-ink">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="space-y-0.5">
          <p className="text-sm font-semibold">Instructor-only view</p>
          <p className="text-[13px]">
            Confidential. Students are told their ratings are anonymous, so do not share this page.
            Views of this page are logged.
          </p>
        </div>
      </div>

      <div className="mt-5 max-w-sm">
        <label htmlFor="attribution-filter" className="mb-1.5 block text-sm font-semibold text-text-primary">
          Find student
        </label>
        <div className="relative">
          <input
            id="attribution-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by student name"
            className="min-h-[48px] w-full rounded-[var(--radius-control)] border border-border-subtle bg-surface-card py-2.5 pl-3.5 pr-10 text-sm text-text-primary placeholder:text-text-muted/70 transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
          <Search
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <Card padding="lg" className="mt-5 space-y-1.5">
          <h2 className="text-lg font-medium text-text-primary">
            {attribution.evaluations.length === 0 ? 'No evaluations yet' : 'No matches'}
          </h2>
          <p className="text-sm text-text-muted">
            {attribution.evaluations.length === 0
              ? 'No evaluations were submitted.'
              : 'No evaluations match that name.'}
          </p>
        </Card>
      ) : (
        <div className="mt-5 space-y-5">
          {[...byTeam.entries()].map(([teamName, evaluations]) => (
            <Card as="section" key={teamName} padding="md" className="space-y-4">
              <h2 className="text-lg font-medium text-text-primary">
                {teamName}{' '}
                <span className="text-sm text-text-muted">({evaluations.length} evaluations)</span>
              </h2>
              <ul className="space-y-2.5">
                {evaluations.map((evaluation) => (
                  <EvaluationCard key={evaluation.evaluationId} evaluation={evaluation} />
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
