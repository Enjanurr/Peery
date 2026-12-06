import { ArrowRight, Calendar, Flag, Plus, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { listInstructorProjects } from '../../api/projectApi.ts';
import Card from '../../components/Card.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import StatusBadge from '../../components/StatusBadge.tsx';
import { useAsyncData } from '../../hooks/useAsyncData.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import { formatDateTime, getEvaluationState } from '../../utils/dates.ts';

function DashboardSkeleton() {
  return (
    <div aria-busy="true" className="mt-6 space-y-6">
      <span className="sr-only">Loading your instructor overview…</span>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <Card key={idx} padding="md" className="min-h-[120px] space-y-3">
            <div className="h-3.5 w-24 animate-pulse rounded bg-surface-elevated" />
            <div className="h-8 w-16 animate-pulse rounded bg-surface-elevated" />
          </Card>
        ))}
      </div>
      <Card padding="md" className="space-y-3">
        <div className="h-5 w-48 animate-pulse rounded bg-surface-elevated" />
        <div className="h-4 w-72 animate-pulse rounded bg-surface-elevated" />
      </Card>
    </div>
  );
}

export default function InstructorDashboard() {
  const { user } = useAuth();
  const { data: projects, loading, error, reload } = useAsyncData(listInstructorProjects, [], {
    cacheKey: 'instructor:projects',
  });

  const now = new Date();
  const withState = (projects ?? []).map((project) => ({
    project,
    state: getEvaluationState(project.evalStartDate, project.evalEndDate, now),
  }));
  const openItems = withState.filter((item) => item.state === 'OPEN');
  const upcomingItems = withState.filter((item) => item.state === 'NOT_OPEN');
  const closedItems = withState.filter((item) => item.state === 'CLOSED');
  const totalTeams = (projects ?? []).reduce((sum, p) => sum + p.teamCount, 0);
  const totalStudents = (projects ?? []).reduce((sum, p) => sum + p.studentCount, 0);
  const totalOpenReports = (projects ?? []).reduce((sum, p) => sum + p.openReportCount, 0);
  const nextDeadline = [...openItems]
    .sort(
      (a, b) =>
        new Date(a.project.evalEndDate).getTime() - new Date(b.project.evalEndDate).getTime(),
    )[0]?.project;

  const firstName = user?.fullName?.trim().split(/\s+/)[0];

  return (
    <DashboardLayout
      title="A clear view of every team."
      subtitle={firstName ? `Welcome back, ${firstName}. Manage projects, teams, results and grades.` : 'Manage projects, teams, results and grades.'}
      breadcrumb="Instructor workspace  /  Overview"
      headerAction={
        <Link
          to="/instructor/projects"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] border border-brand bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:border-brand-hover hover:bg-brand-hover"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Manage projects
        </Link>
      }
    >
      {error && <ErrorAlert message={error} onRetry={reload} className="mt-6" />}

      {loading && !projects ? (
        <DashboardSkeleton />
      ) : projects ? (
        <div className="mt-6 space-y-6">
          <section aria-label="Workspace summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card padding="md" className="flex min-h-[120px] flex-col justify-between gap-2">
              <p className="text-[13px] text-text-muted">Active projects</p>
              <p className="text-[32px] font-normal leading-tight tabular-nums text-text-primary">
                {openItems.length}
              </p>
              <p className="text-xs text-text-muted">
                {upcomingItems.length} upcoming · {closedItems.length} closed
                {totalOpenReports > 0 ? ` · ${totalOpenReports} open reports` : ''}
              </p>
            </Card>
            <Card padding="md" className="flex min-h-[120px] flex-col justify-between gap-2">
              <p className="text-[13px] text-text-muted">Teams</p>
              <p className="text-[32px] font-normal leading-tight tabular-nums text-text-primary">
                {totalTeams}
              </p>
              <p className="text-xs text-text-muted">Across {projects.length} projects</p>
            </Card>
            <Card padding="md" className="flex min-h-[120px] flex-col justify-between gap-2">
              <p className="text-[13px] text-text-muted">Students</p>
              <p className="text-[32px] font-normal leading-tight tabular-nums text-text-primary">
                {totalStudents}
              </p>
              <p className="text-xs text-text-muted">Assigned to teams</p>
            </Card>
            <Card padding="md" className="flex min-h-[120px] flex-col justify-between gap-2">
              <p className="text-[13px] text-text-muted">Next deadline</p>
              <p className="text-lg font-normal leading-tight text-text-primary">
                {nextDeadline ? formatDateTime(nextDeadline.evalEndDate) : 'None'}
              </p>
              <p className="truncate text-xs text-text-muted">
                {nextDeadline ? nextDeadline.title : 'No open evaluations'}
              </p>
            </Card>
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-normal text-text-primary">Your projects</h2>
              {projects.length > 0 && (
                <Link
                  to="/instructor/projects"
                  className="text-sm font-medium text-brand hover:text-brand-hover hover:underline"
                >
                  View all →
                </Link>
              )}
            </div>

            {projects.length === 0 ? (
              <Card padding="lg" className="space-y-3">
                <h3 className="text-lg font-medium text-text-primary">No projects yet</h3>
                <p className="text-sm text-text-muted">
                  Create your first peer-evaluation project to set a deadline and build teams.
                </p>
                <Link
                  to="/instructor/projects"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] border border-brand bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:border-brand-hover hover:bg-brand-hover"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Create project
                </Link>
              </Card>
            ) : (
              <div className="space-y-4">
                {projects.slice(0, 5).map((project) => (
                  <Card
                    key={project.id}
                    padding="md"
                    className="flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-lg font-medium text-text-primary">{project.title}</h3>
                        <StatusBadge start={project.evalStartDate} end={project.evalEndDate} />
                        {project.openReportCount > 0 && (
                          <Link
                            to={`/instructor/projects/${project.id}/reports`}
                            className="inline-flex items-center gap-1 rounded-full bg-status-danger-soft px-2.5 py-1 text-xs font-semibold text-status-danger-ink transition hover:opacity-90"
                          >
                            <Flag className="h-3 w-3" aria-hidden="true" />
                            {project.openReportCount}{' '}
                            {project.openReportCount === 1 ? 'report' : 'reports'}
                          </Link>
                        )}
                      </div>
                      <p className="text-sm text-text-muted">
                        {project.teamCount} {project.teamCount === 1 ? 'team' : 'teams'} ·{' '}
                        {project.studentCount} {project.studentCount === 1 ? 'student' : 'students'}
                      </p>
                      <p className="flex items-center gap-1.5 text-[13px] text-text-muted">
                        <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                        Due {formatDateTime(project.evalEndDate)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        to={`/instructor/projects/${project.id}/results`}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-4 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface-base"
                      >
                        View results
                      </Link>
                      <Link
                        to={`/instructor/projects/${project.id}`}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--radius-control)] border border-brand bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:border-brand-hover hover:bg-brand-hover"
                      >
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        Manage project
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border-brand bg-brand-soft p-4 text-brand-ink">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">Student results stay hidden until the deadline.</p>
              <p className="text-[13px]">
                Evaluator names are visible only to instructors, after the evaluation window closes.
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </DashboardLayout>
  );
}
