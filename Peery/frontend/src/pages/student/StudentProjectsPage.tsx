import { ArrowLeft, ArrowRight, BarChart3, ClipboardCheck, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { listMyProjects } from '../../api/projectApi.ts';
import Card from '../../components/Card.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import ProjectCard from '../../components/ProjectCard.tsx';
import { useAsyncData } from '../../hooks/useAsyncData.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import { getEvaluationState } from '../../utils/dates.ts';

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function ProjectsSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-5 md:grid-cols-2">
      <span className="sr-only">Loading your projects…</span>
      {[0, 1].map((idx) => (
        <Card key={idx} padding="md" className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="h-5 w-44 animate-pulse rounded bg-surface-elevated" />
            <div className="h-6 w-24 animate-pulse rounded-full bg-surface-elevated" />
          </div>
          <div className="h-4 w-full animate-pulse rounded bg-surface-elevated" />
          <div className="h-3.5 w-48 animate-pulse rounded bg-surface-elevated" />
          <div className="flex gap-2.5 border-t border-border-muted pt-4">
            <div className="h-11 w-40 animate-pulse rounded-[var(--radius-control)] bg-surface-elevated" />
            <div className="h-11 w-28 animate-pulse rounded-[var(--radius-control)] bg-surface-elevated" />
          </div>
        </Card>
      ))}
    </div>
  );
}

export default function StudentProjectsPage() {
  const { data: projects, loading, error, reload } = useAsyncData(listMyProjects, [], {
    cacheKey: 'student:projects',
  });

  return (
    <DashboardLayout
      title="My projects"
      subtitle="Select a project to evaluate teammates or view released peer-evaluation results."
      breadcrumb="Student workspace  /  Evaluations"
      headerAction={
        <Link
          to="/student"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-3.5 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface-base"
        >
          <ArrowLeft className="h-4 w-4 text-text-muted" aria-hidden="true" />
          Overview
        </Link>
      }
    >
      <div className="mt-6 space-y-6">
        {loading && !projects && <ProjectsSkeleton />}
        {error && <ErrorAlert message={error} onRetry={reload} />}

        {projects && projects.length === 0 && (
          <Card padding="lg" className="space-y-2">
            <h2 className="text-xl font-normal text-text-primary">No evaluations yet</h2>
            <p className="text-sm text-text-muted">
              Your assigned projects and peer evaluations will appear here once your instructor
              enrolls you.
            </p>
          </Card>
        )}

        {projects && projects.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2">
            {projects.map((project) => {
              const isClosed =
                getEvaluationState(project.evalStartDate, project.evalEndDate) === 'CLOSED';
              return (
              <ProjectCard
                key={project.id}
                title={project.title}
                description={project.description}
                evalStartDate={project.evalStartDate}
                evalEndDate={project.evalEndDate}
              >
                {project.team ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-text-primary">
                        <Users className="h-4 w-4 text-brand" aria-hidden="true" />
                        <span>Team {project.team.name}</span>
                      </p>
                      {project.team.teammates.length === 0 ? (
                        <p className="text-xs text-text-muted">No teammates assigned yet.</p>
                      ) : (
                        <ul className="flex flex-wrap gap-2">
                          {project.team.teammates.map((mate) => (
                            <li
                              key={mate.id}
                              className="inline-flex items-center gap-1.5 rounded-full bg-surface-base px-2.5 py-1 text-xs font-medium text-text-primary"
                            >
                              <span
                                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand-soft text-[10px] font-semibold text-brand-ink"
                                aria-hidden="true"
                              >
                                {initialsOf(mate.fullName)}
                              </span>
                              <span>{mate.fullName}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <Link
                        to={`/student/projects/${project.id}/evaluations`}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-brand bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:border-brand-hover hover:bg-brand-hover sm:flex-none"
                      >
                        {isClosed ? (
                          <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        )}
                        {isClosed ? 'Review evaluations' : 'Evaluate teammates'}
                      </Link>
                      <Link
                        to={`/student/projects/${project.id}/results`}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-4 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface-base sm:flex-none"
                      >
                        <BarChart3 className="h-4 w-4 text-text-muted" aria-hidden="true" />
                        View results
                      </Link>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-text-muted">
                    You have not been assigned to a team yet.
                  </p>
                )}
              </ProjectCard>
              );
            })}
          </div>
        )}

        <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border-brand bg-brand-soft p-4 text-[13px] text-brand-ink">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Your identity is hidden from teammates. Only your instructor can see who submitted each
            evaluation.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}