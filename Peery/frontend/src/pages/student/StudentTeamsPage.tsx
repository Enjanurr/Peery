import { ArrowRight, BarChart3, Calendar, ClipboardCheck, FolderKanban, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { listMyTeams } from '../../api/projectApi.ts';
import Card from '../../components/Card.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import StatusBadge, { Badge } from '../../components/StatusBadge.tsx';
import { useAsyncData } from '../../hooks/useAsyncData.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import { formatDateTime } from '../../utils/dates.ts';

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function TeamsSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-5 md:grid-cols-2">
      <span className="sr-only">Loading your teams…</span>
      {[0, 1].map((idx) => (
        <Card key={idx} padding="md" className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="h-5 w-40 animate-pulse rounded bg-surface-elevated" />
            <div className="h-6 w-24 animate-pulse rounded-full bg-surface-elevated" />
          </div>
          <div className="h-4 w-56 animate-pulse rounded bg-surface-elevated" />
          <div className="h-16 w-full animate-pulse rounded bg-surface-elevated" />
        </Card>
      ))}
    </div>
  );
}

export default function StudentTeamsPage() {
  const { user } = useAuth();
  const { data: teams, loading, error, reload } = useAsyncData(listMyTeams, [], {
    cacheKey: 'student:teams',
  });

  return (
    <DashboardLayout
      title="My teams"
      subtitle="View your assigned project teams, evaluation schedules, and teammate rosters."
      breadcrumb="Student workspace  /  Teams"
      headerAction={
        <Link
          to="/student/projects"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-3.5 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface-base"
        >
          <FolderKanban className="h-4 w-4 text-text-muted" aria-hidden="true" />
          Evaluations
        </Link>
      }
    >
      <div className="mt-6 space-y-6">
        {loading && !teams && <TeamsSkeleton />}
        {error && <ErrorAlert message={error} onRetry={reload} />}

        {teams && teams.length === 0 && (
          <Card padding="lg" className="space-y-2">
            <h2 className="text-xl font-normal text-text-primary">No teams yet</h2>
            <p className="text-sm text-text-muted">
              Your teams and project details will appear here once your instructor assigns you to a
              project team.
            </p>
          </Card>
        )}

        {teams && teams.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2">
            {teams.map((team) => (
              <Card key={team.id} as="section" padding="md" className="flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-semibold text-text-primary">
                        {team.name}
                      </h2>
                      <p className="mt-0.5 truncate text-xs font-medium text-brand-ink">
                        {team.projectTitle}
                      </p>
                    </div>
                    <StatusBadge start={team.evalStartDate} end={team.evalEndDate} />
                  </div>

                  {team.projectDescription && (
                    <p className="line-clamp-2 text-sm text-text-muted">{team.projectDescription}</p>
                  )}

                  <div className="flex items-center gap-2 text-xs text-text-muted">
                    <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {formatDateTime(team.evalStartDate)} → {formatDateTime(team.evalEndDate)}
                    </span>
                  </div>

                  <div className="space-y-2 border-t border-border-muted pt-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-muted">
                      <Users className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                      Team roster ({team.members.length})
                    </p>
                    <ul className="space-y-2">
                      {team.members.map((member) => {
                        const isMe = user?.id === member.id;
                        return (
                          <li
                            key={member.id}
                            className="flex items-center gap-2.5 rounded-[var(--radius-control)] bg-surface-base px-3 py-2 text-sm"
                          >
                            <span
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[11px] font-semibold text-brand-ink"
                              aria-hidden="true"
                            >
                              {initialsOf(member.fullName)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <p className="truncate font-medium text-text-primary">
                                  {member.fullName}
                                </p>
                                {isMe && <Badge tone="finalized">You</Badge>}
                              </div>
                              <p className="truncate text-xs text-text-muted">{member.email}</p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 border-t border-border-muted pt-3">
                  <Link
                    to={`/student/projects/${team.projectId}/evaluations`}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-hover sm:flex-none"
                  >
                    {team.evaluationState === 'CLOSED' ? (
                      <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    )}
                    {team.evaluationState === 'CLOSED'
                      ? 'Review evaluations'
                      : 'Evaluate teammates'}
                  </Link>
                  <Link
                    to={`/student/projects/${team.projectId}/results`}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-4 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface-base sm:flex-none"
                  >
                    <BarChart3 className="h-4 w-4 text-text-muted" aria-hidden="true" />
                    View results
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}

        <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border-brand bg-brand-soft p-4 text-[13px] text-brand-ink">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Your peer evaluations remain confidential. Teammates can see team membership here,
            never who submitted individual ratings or comments.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
