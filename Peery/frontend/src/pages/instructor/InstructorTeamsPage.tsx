import { ArrowRight, Calendar, FolderKanban, Search, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { listInstructorTeams } from '../../api/projectApi.ts';
import Card from '../../components/Card.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import SelectField from '../../components/SelectField.tsx';
import StatusBadge from '../../components/StatusBadge.tsx';
import { useAsyncData } from '../../hooks/useAsyncData.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import { formatDateTime } from '../../utils/dates.ts';

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function TeamsSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-5 md:grid-cols-2">
      <span className="sr-only">Loading teams…</span>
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

export default function InstructorTeamsPage() {
  const { data: teams, loading, error, reload } = useAsyncData(listInstructorTeams, [], {
    cacheKey: 'instructor:teams',
  });
  const [search, setSearch] = useState<string>('');
  const [projectFilter, setProjectFilter] = useState<string>('ALL');

  const projectOptions = useMemo(() => {
    if (!teams) return [];
    const map = new Map<number, string>();
    for (const t of teams) {
      if (!map.has(t.projectId)) {
        map.set(t.projectId, t.projectTitle);
      }
    }
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [teams]);

  const filteredTeams = useMemo(() => {
    if (!teams) return [];
    const q = search.trim().toLowerCase();
    return teams.filter((team) => {
      if (projectFilter !== 'ALL' && String(team.projectId) !== projectFilter) {
        return false;
      }
      if (!q) return true;
      return (
        team.name.toLowerCase().includes(q) ||
        team.projectTitle.toLowerCase().includes(q) ||
        team.members.some(
          (m) => m.fullName.toLowerCase().includes(q) || m.email.toLowerCase().includes(q),
        )
      );
    });
  }, [teams, search, projectFilter]);

  const totalMembers = useMemo(
    () => (teams ?? []).reduce((sum, team) => sum + team.members.length, 0),
    [teams],
  );

  return (
    <DashboardLayout
      title="Teams"
      subtitle="Browse every team across your projects, review rosters, and jump straight into management."
      breadcrumb="Instructor workspace  /  Teams"
      headerAction={
        <Link
          to="/instructor/projects"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-3.5 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface-base"
        >
          <FolderKanban className="h-4 w-4 text-text-muted" aria-hidden="true" />
          All projects
        </Link>
      }
    >
      <div className="mt-6 space-y-6">
        {loading && !teams && <TeamsSkeleton />}
        {error && <ErrorAlert message={error} onRetry={reload} />}

        {teams && teams.length === 0 && (
          <Card padding="lg" className="space-y-3">
            <h2 className="text-xl font-normal text-text-primary">No teams created yet</h2>
            <p className="text-sm text-text-muted">
              Open any project to create teams and assign students to them.
            </p>
            <div>
              <Link
                to="/instructor/projects"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-[var(--radius-control)] bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-hover"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                Go to projects
              </Link>
            </div>
          </Card>
        )}

        {teams && teams.length > 0 && (
          <>
            {/* Summary strip */}
            <div className="grid gap-4 sm:grid-cols-3">
              <Card padding="sm" className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-text-muted">Total teams</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-text-primary">
                    {teams.length}
                  </p>
                </div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
              </Card>
              <Card padding="sm" className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-text-muted">Team memberships</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-text-primary">
                    {totalMembers}
                  </p>
                </div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-status-success-soft text-status-success-ink">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
              </Card>
              <Card padding="sm" className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-text-muted">Projects with teams</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-text-primary">
                    {projectOptions.length}
                  </p>
                </div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-elevated text-text-muted">
                  <FolderKanban className="h-5 w-5" aria-hidden="true" />
                </span>
              </Card>
            </div>

            {/* Filter bar */}
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_240px]">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by team, project, student name, or email…"
                  aria-label="Search teams"
                  className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-border-subtle bg-surface-card pl-10 pr-3.5 text-sm text-text-primary placeholder:text-text-muted/70 transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>
              <SelectField
                aria-label="Filter by project"
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="min-h-[44px] text-sm"
              >
                <option value="ALL">All projects ({projectOptions.length})</option>
                {projectOptions.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.title}
                  </option>
                ))}
              </SelectField>
            </div>

            {filteredTeams.length === 0 ? (
              <Card padding="md">
                <p className="text-sm text-text-muted">
                  No teams match your current search or project filter.
                </p>
              </Card>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {filteredTeams.map((team) => (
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
                        <p className="line-clamp-2 text-sm text-text-muted">
                          {team.projectDescription}
                        </p>
                      )}

                      <div className="flex items-center gap-2 text-xs text-text-muted">
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {formatDateTime(team.evalStartDate)} → {formatDateTime(team.evalEndDate)}
                        </span>
                      </div>

                      <div className="space-y-2 border-t border-border-muted pt-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                          Members ({team.members.length})
                        </p>
                        {team.members.length === 0 ? (
                          <p className="rounded-[var(--radius-control)] border border-dashed border-border-subtle bg-surface-base px-3 py-3 text-center text-xs text-text-muted">
                            No students assigned to this team yet.
                          </p>
                        ) : (
                          <ul className="space-y-2">
                            {team.members.map((member) => (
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
                                  <p className="truncate font-medium text-text-primary">
                                    {member.fullName}
                                  </p>
                                  <p className="truncate text-xs text-text-muted">{member.email}</p>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-border-muted pt-3">
                      <Link
                        to={`/instructor/projects/${team.projectId}`}
                        className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-hover sm:flex-none"
                      >
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        Manage in project
                      </Link>
                      <Link
                        to={`/instructor/projects/${team.projectId}/results`}
                        className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-4 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface-base sm:flex-none"
                      >
                        Results
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
