import { ArrowRight, Calendar, FolderKanban, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { listMyProjects } from '../../api/projectApi.ts';
import Card from '../../components/Card.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import StatusBadge, { Badge } from '../../components/StatusBadge.tsx';
import { useAsyncData } from '../../hooks/useAsyncData.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import { formatRemaining } from '../../utils/countdown.ts';
import { formatDateTime, getEvaluationState } from '../../utils/dates.ts';

function firstNameOf(fullName?: string): string {
  const first = fullName?.trim().split(/\s+/)[0];
  return first || 'there';
}

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" className="mt-6 space-y-6">
      <span className="sr-only">Loading your student overview…</span>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <Card key={idx} padding="md" className="min-h-[132px] space-y-3">
            <div className="h-3.5 w-28 animate-pulse rounded bg-surface-elevated" />
            <div className="h-8 w-20 animate-pulse rounded bg-surface-elevated" />
            <div className="h-3 w-36 animate-pulse rounded bg-surface-elevated" />
          </Card>
        ))}
      </div>
      <Card padding="md" className="space-y-4">
        <div className="h-5 w-44 animate-pulse rounded bg-surface-elevated" />
        <div className="h-4 w-64 animate-pulse rounded bg-surface-elevated" />
        <div className="space-y-3 pt-2">
          {[0, 1].map((row) => (
            <div key={row} className="h-14 w-full animate-pulse rounded-[var(--radius-control)] bg-surface-elevated" />
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data: projects, loading, error, reload } = useAsyncData(listMyProjects, [], {
    cacheKey: 'student:projects',
  });

  const firstName = firstNameOf(user?.fullName);
  const now = new Date();
  const nowIso = now.toISOString();

  const categorized = (projects ?? []).map((project) => ({
    project,
    state: getEvaluationState(project.evalStartDate, project.evalEndDate, now),
  }));

  const openItems = categorized
    .filter((item) => item.state === 'OPEN')
    .sort(
      (a, b) =>
        new Date(a.project.evalEndDate).getTime() - new Date(b.project.evalEndDate).getTime(),
    );
  const upcomingItems = categorized
    .filter((item) => item.state === 'NOT_OPEN')
    .sort(
      (a, b) =>
        new Date(a.project.evalStartDate).getTime() - new Date(b.project.evalStartDate).getTime(),
    );
  const activeItems = [...openItems, ...upcomingItems];
  const closedItems = categorized
    .filter((item) => item.state === 'CLOSED')
    .sort(
      (a, b) =>
        new Date(b.project.evalEndDate).getTime() - new Date(a.project.evalEndDate).getTime(),
    );

  const openTeammateCount = openItems.reduce(
    (sum, item) => sum + (item.project.team?.teammates.length ?? 0),
    0,
  );
  const nextOpen = openItems[0]?.project ?? null;
  const nextUpcoming = upcomingItems[0]?.project ?? null;

  return (
    <DashboardLayout
      title={`Hi ${firstName}, make your voice count.`}
      subtitle="Submit confidential peer evaluations and track released results across your assigned projects."
      breadcrumb="Student workspace  /  Overview"
      headerAction={
        <Link
          to="/student/projects"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-4 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface-base"
        >
          <FolderKanban className="h-4 w-4 text-text-muted" aria-hidden="true" />
          All projects
        </Link>
      }
    >
      {error && <ErrorAlert message={error} onRetry={reload} className="mt-6" />}

      {loading && !projects ? (
        <DashboardSkeleton />
      ) : projects ? (
        <div className="mt-6 space-y-6">
          {/* KPI Summary Row (Figma 141:20469) */}
          <section aria-label="Workspace summary" className="grid gap-4 sm:grid-cols-3">
            <Card padding="md" className="flex min-h-[136px] flex-col justify-between gap-2">
              <p className="text-[13px] text-text-muted">Assigned projects</p>
              <p className="text-[32px] font-normal leading-tight tabular-nums text-text-primary">
                {projects.length}
              </p>
              <p className="text-xs text-text-muted">
                {openItems.length} open · {closedItems.length} closed
              </p>
            </Card>

            <Card padding="md" className="flex min-h-[136px] flex-col justify-between gap-2">
              <p className="text-[13px] text-text-muted">Open evaluations</p>
              <p className="text-[32px] font-normal leading-tight tabular-nums text-text-primary">
                {openItems.length}
              </p>
              <p className="text-xs text-text-muted">
                {openTeammateCount > 0
                  ? `${openTeammateCount} ${openTeammateCount === 1 ? 'teammate' : 'teammates'} in open windows`
                  : 'No open teammate evaluations right now'}
              </p>
            </Card>

            <Card padding="md" className="flex min-h-[136px] flex-col justify-between gap-2">
              <p className="text-[13px] text-text-muted">Next deadline</p>
              {nextOpen ? (
                <>
                  <p className="text-[32px] font-normal leading-tight tabular-nums text-text-primary">
                    {formatRemaining(nextOpen.evalEndDate, nowIso)}
                  </p>
                  <p className="truncate text-xs text-text-muted" title={nextOpen.title}>
                    Due {formatDateTime(nextOpen.evalEndDate)} · {nextOpen.title}
                  </p>
                </>
              ) : nextUpcoming ? (
                <>
                  <p className="text-2xl font-normal leading-tight text-text-primary">Upcoming</p>
                  <p className="truncate text-xs text-text-muted" title={nextUpcoming.title}>
                    Opens {formatDateTime(nextUpcoming.evalStartDate)}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-2xl font-normal leading-tight text-text-primary">None</p>
                  <p className="text-xs text-text-muted">No active evaluation deadlines</p>
                </>
              )}
            </Card>
          </section>

          {/* Active Evaluations Section (Figma 141:20482) */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-normal text-text-primary">Your evaluations</h2>
              {projects.length > 0 && (
                <Link
                  to="/student/projects"
                  className="text-sm font-medium text-brand hover:text-brand-hover hover:underline"
                >
                  View all →
                </Link>
              )}
            </div>

            {activeItems.length === 0 ? (
              <Card padding="lg" className="space-y-2">
                <h3 className="text-lg font-medium text-text-primary">No active evaluations</h3>
                <p className="text-sm text-text-muted">
                  {closedItems.length > 0
                    ? 'All of your evaluation windows have closed. Check your released results below.'
                    : 'Your assigned evaluations will appear here once your instructor adds you to a project.'}
                </p>
              </Card>
            ) : (
              <div className="space-y-4">
                {activeItems.map(({ project, state }) => (
                  <Card key={project.id} padding="md" className="space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-lg font-medium text-text-primary">{project.title}</h3>
                        <p className="text-sm text-text-muted">
                          {project.team
                            ? `Team ${project.team.name}`
                            : 'Not assigned to a team yet'}
                          {project.description ? ` · ${project.description}` : ''}
                        </p>
                      </div>
                      <StatusBadge start={project.evalStartDate} end={project.evalEndDate} />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {state === 'OPEN'
                          ? `Due ${formatDateTime(project.evalEndDate)}`
                          : `Opens ${formatDateTime(project.evalStartDate)}`}
                      </span>
                      {project.team && (
                        <Link
                          to={`/student/projects/${project.id}/evaluations`}
                          className="font-medium text-brand hover:text-brand-hover hover:underline"
                        >
                          Open checklist →
                        </Link>
                      )}
                    </div>

                    {project.team ? (
                      project.team.teammates.length === 0 ? (
                        <p className="border-t border-border-muted pt-4 text-sm text-text-muted">
                          No teammates assigned to your team yet.
                        </p>
                      ) : (
                        <ul className="divide-y divide-border-muted border-t border-border-muted pt-1">
                          {project.team.teammates.map((mate) => (
                            <li
                              key={mate.id}
                              className="flex flex-wrap items-center justify-between gap-3 py-3 last:pb-0 sm:flex-nowrap"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <span
                                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand-ink"
                                  aria-hidden="true"
                                >
                                  {initialsOf(mate.fullName)}
                                </span>
                                <span className="truncate text-sm font-semibold text-text-primary">
                                  {mate.fullName}
                                </span>
                              </div>
                              {state === 'OPEN' ? (
                                <Link
                                  to={`/student/projects/${project.id}/evaluations/${mate.id}`}
                                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-brand bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:border-brand-hover hover:bg-brand-hover"
                                >
                                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                  Evaluate
                                </Link>
                              ) : (
                                <Badge tone="neutral">Opens soon</Badge>
                              )}
                            </li>
                          ))}
                        </ul>
                      )
                    ) : null}
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* Anonymity Info Banner (Figma 141:20525) */}
          <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border-brand bg-brand-soft p-4 text-brand-ink">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">Honest feedback. Protected identity.</p>
              <p className="text-[13px]">
                Your identity is hidden from teammates. Only your instructor can see who submitted
                each evaluation.
              </p>
            </div>
          </div>

          {/* Released / Closed Projects Section (Figma 141:20527) */}
          {closedItems.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-normal text-text-primary">Released results</h2>
              <div className="space-y-4">
                {closedItems.map(({ project }) => (
                  <Card
                    key={project.id}
                    padding="md"
                    className="flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <h3 className="text-lg font-medium text-text-primary">{project.title}</h3>
                      <p className="text-sm text-text-muted">
                        {project.team ? `Team ${project.team.name} · ` : ''}
                        Closed {formatDateTime(project.evalEndDate)}
                      </p>
                      <Badge tone="released">Released</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {project.team && (
                        <Link
                          to={`/student/projects/${project.id}/evaluations`}
                          className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-control)] border border-transparent px-3.5 py-2 text-sm font-medium text-text-muted transition hover:bg-surface-base hover:text-text-primary"
                        >
                          Review evaluations
                        </Link>
                      )}
                      <Link
                        to={`/student/projects/${project.id}/results`}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-4 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface-base"
                      >
                        View results
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : null}
    </DashboardLayout>
  );
}
