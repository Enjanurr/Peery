import { ArrowRight, Flag, Plus, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createProject, listInstructorProjects } from '../../api/projectApi.ts';
import Button from '../../components/Button.tsx';
import Card from '../../components/Card.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import ProjectCard from '../../components/ProjectCard.tsx';
import ProjectForm from '../../components/ProjectForm.tsx';
import { useAsyncData } from '../../hooks/useAsyncData.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import type { ProjectPayload } from '../../types/project.ts';
import { invalidateCache } from '../../utils/apiCache.ts';

function ProjectsSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-5 md:grid-cols-2">
      <span className="sr-only">Loading projects…</span>
      {[0, 1].map((idx) => (
        <Card key={idx} padding="md" className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="h-5 w-44 animate-pulse rounded bg-surface-elevated" />
            <div className="h-6 w-24 animate-pulse rounded-full bg-surface-elevated" />
          </div>
          <div className="h-4 w-full animate-pulse rounded bg-surface-elevated" />
          <div className="h-3.5 w-48 animate-pulse rounded bg-surface-elevated" />
        </Card>
      ))}
    </div>
  );
}

export default function InstructorProjectsPage() {
  const navigate = useNavigate();
  const { data: projects, loading, error, reload } = useAsyncData(listInstructorProjects, [], {
    cacheKey: 'instructor:projects',
  });
  const [showForm, setShowForm] = useState<boolean>(false);

  const handleCreate = async (payload: ProjectPayload): Promise<void> => {
    const created = await createProject(payload);
    invalidateCache('instructor:projects');
    navigate(`/instructor/projects/${created.id}`);
  };

  return (
    <DashboardLayout
      title="Projects"
      subtitle="Create peer-evaluation projects, build teams, and review results."
      breadcrumb="Instructor workspace  /  Projects"
      headerAction={
        !showForm ? (
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create project
          </Button>
        ) : undefined
      }
    >
      <div className="mt-6 space-y-6">
        {showForm && (
          <Card padding="md" className="max-w-3xl space-y-5">
            <div className="space-y-0.5 border-b border-border-muted pb-4">
              <h2 className="text-xl font-normal text-text-primary">Create a peer evaluation</h2>
              <p className="text-sm text-text-muted">
                Set the title and evaluation window. You will add teams on the next screen.
              </p>
            </div>
            <ProjectForm
              submitLabel="Create project"
              onSubmit={handleCreate}
              onCancel={() => setShowForm(false)}
            />
          </Card>
        )}

        {loading && !projects && <ProjectsSkeleton />}
        {error && <ErrorAlert message={error} onRetry={reload} />}

        {projects && projects.length === 0 && !showForm && (
          <Card padding="lg" className="space-y-2">
            <h2 className="text-xl font-normal text-text-primary">No projects yet</h2>
            <p className="text-sm text-text-muted">
              Create your first project to start collecting peer evaluations.
            </p>
          </Card>
        )}

        {projects && projects.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                title={project.title}
                description={project.description}
                evalStartDate={project.evalStartDate}
                evalEndDate={project.evalEndDate}
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-sm text-text-primary">
                      <Users className="h-4 w-4 text-brand" aria-hidden="true" />
                      {project.teamCount} {project.teamCount === 1 ? 'team' : 'teams'} ·{' '}
                      {project.studentCount} {project.studentCount === 1 ? 'student' : 'students'}
                    </p>
                    {project.openReportCount > 0 && (
                      <Link
                        to={`/instructor/projects/${project.id}/reports`}
                        className="inline-flex items-center gap-1 rounded-full bg-status-danger-soft px-2.5 py-1 text-xs font-semibold text-status-danger-ink transition hover:opacity-90"
                      >
                        <Flag className="h-3 w-3" aria-hidden="true" />
                        {project.openReportCount}{' '}
                        {project.openReportCount === 1 ? 'open report' : 'open reports'}
                      </Link>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <Link
                      to={`/instructor/projects/${project.id}`}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-brand bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:border-brand-hover hover:bg-brand-hover sm:flex-none"
                    >
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      Manage project
                    </Link>
                    <Link
                      to={`/instructor/projects/${project.id}/results`}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-4 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface-base sm:flex-none"
                    >
                      View results
                    </Link>
                  </div>
                </div>
              </ProjectCard>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
