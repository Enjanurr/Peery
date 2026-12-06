import { ArrowLeft, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import Button from '../../components/Button.tsx';
import Card from '../../components/Card.tsx';
import ConfirmDialog from '../../components/ConfirmDialog.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import ProjectForm from '../../components/ProjectForm.tsx';
import ProjectTabs from '../../components/ProjectTabs.tsx';
import ReopenProjectDialog from '../../components/ReopenProjectDialog.tsx';
import StatusBadge from '../../components/StatusBadge.tsx';
import TeamPanel from '../../components/TeamPanel.tsx';
import { useProjectDetail } from '../../hooks/useProjectDetail.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import { formatDateTime, getEvaluationState } from '../../utils/dates.ts';
import { parsePositiveIntParam } from '../../utils/params.ts';

type PendingConfirm =
  | { kind: 'project' }
  | { kind: 'team'; teamId: number; teamName: string };

function DetailSkeleton() {
  return (
    <div aria-busy="true" className="mt-6 space-y-5">
      <span className="sr-only">Loading project…</span>
      <Card padding="md" className="space-y-3">
        <div className="h-6 w-28 animate-pulse rounded-full bg-surface-elevated" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-surface-elevated" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-surface-elevated" />
      </Card>
      <div className="grid gap-5 md:grid-cols-2">
        {[0, 1].map((idx) => (
          <Card key={idx} padding="md" className="space-y-3">
            <div className="h-5 w-32 animate-pulse rounded bg-surface-elevated" />
            <div className="h-9 w-full animate-pulse rounded bg-surface-elevated" />
          </Card>
        ))}
      </div>
    </div>
  );
}

export default function InstructorProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const id = parsePositiveIntParam(projectId);
  const navigate = useNavigate();

  const {
    project,
    availableStudents,
    loading,
    error,
    reload,
    editing,
    setEditing,
    teamName,
    setTeamName,
    busy,
    actionError,
    updateProjectDetails,
    reopenProjectDetails,
    removeProject,
    submitNewTeam,
    removeTeam,
    assignMember,
    unassignMember,
  } = useProjectDetail(id);

  const [confirmState, setConfirmState] = useState<PendingConfirm | null>(null);
  const [reopenOpen, setReopenOpen] = useState<boolean>(false);

  if (id === null) {
    return <Navigate to="/instructor/projects" replace />;
  }

  const handleAddTeam = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    await submitNewTeam();
  };

  const handleConfirmedDelete = async (): Promise<void> => {
    if (!confirmState) return;
    if (confirmState.kind === 'project') {
      const ok = await removeProject();
      setConfirmState(null);
      if (ok) navigate('/instructor/projects', { replace: true });
    } else {
      await removeTeam(confirmState.teamId);
      setConfirmState(null);
    }
  };

  const backAction = (
    <Link
      to="/instructor/projects"
      className="inline-flex min-h-[40px] items-center gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-3.5 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface-base"
    >
      <ArrowLeft className="h-4 w-4 text-text-muted" aria-hidden="true" />
      All projects
    </Link>
  );

  if (loading && !project) {
    return (
      <DashboardLayout title="Project" breadcrumb="Instructor workspace  /  Projects" headerAction={backAction}>
        <DetailSkeleton />
      </DashboardLayout>
    );
  }

  if (!project) {
    return (
      <DashboardLayout title="Project" breadcrumb="Instructor workspace  /  Projects" headerAction={backAction}>
        <ErrorAlert message={error || 'Project not found.'} onRetry={reload} className="mt-6" />
      </DashboardLayout>
    );
  }

  const isClosed = getEvaluationState(project.evalStartDate, project.evalEndDate) === 'CLOSED';

  return (
    <DashboardLayout
      title={project.title}
      subtitle="Project details, evaluation window and teams."
      breadcrumb="Instructor workspace  /  Projects"
      headerAction={backAction}
    >
      <ProjectTabs projectId={id} active="overview" openReportCount={project.openReportCount} />

      {error && <ErrorAlert message={error} onRetry={reload} className="mt-6" />}

      {actionError && (
        <p
          role="alert"
          className="mt-6 rounded-[var(--radius-card)] border border-status-danger/30 bg-status-danger-soft px-4 py-3 text-sm text-status-danger-ink"
        >
          {actionError}
        </p>
      )}

      {/* Details */}
      <Card as="section" padding="md" className="mt-6">
        {editing ? (
          <div className="space-y-5">
            <h2 className="text-lg font-medium text-text-primary">Edit project details</h2>
            <ProjectForm
              initial={project}
              hasGradeOverrides={project.hasGradeOverrides}
              submitLabel="Save changes"
              onSubmit={updateProjectDetails}
              onCancel={() => setEditing(false)}
            />
          </div>
        ) : (
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-2">
              <StatusBadge start={project.evalStartDate} end={project.evalEndDate} />
              {project.description && (
                <p className="text-sm text-text-primary">{project.description}</p>
              )}
              <p className="text-sm text-text-muted">
                Opens {formatDateTime(project.evalStartDate)} · Deadline{' '}
                {formatDateTime(project.evalEndDate)}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {isClosed && (
                <Button variant="primary" onClick={() => setReopenOpen(true)} disabled={busy}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reopen project
                </Button>
              )}
              <Button variant="secondary" onClick={() => setEditing(true)} disabled={busy}>
                <Pencil className="h-4 w-4" aria-hidden="true" />
                Edit
              </Button>
              <Button
                variant="secondary"
                onClick={() => setConfirmState({ kind: 'project' })}
                disabled={busy}
                className="text-status-danger-ink hover:border-status-danger/40 hover:bg-status-danger-soft"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Teams */}
      <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-normal text-text-primary">
            Teams{' '}
            <span className="text-sm text-text-muted">({project.teams.length})</span>
          </h2>
          <p className="text-sm text-text-muted">
            {availableStudents.length} unassigned {availableStudents.length === 1 ? 'student' : 'students'}
          </p>
        </div>
      </div>

      <form onSubmit={(e) => void handleAddTeam(e)} className="mt-4 flex flex-wrap gap-2.5 sm:flex-nowrap">
        <input
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          placeholder="New team name"
          maxLength={100}
          aria-label="New team name"
          className="min-h-[48px] min-w-0 flex-1 rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted/70 transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
        />
        <Button type="submit" disabled={busy || !teamName.trim()}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add team
        </Button>
      </form>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {project.teams.length === 0 && (
          <Card padding="lg" className="space-y-1.5 md:col-span-2">
            <h3 className="text-lg font-medium text-text-primary">No teams yet</h3>
            <p className="text-sm text-text-muted">Add a team above, then assign students to it.</p>
          </Card>
        )}
        {project.teams.map((team) => (
          <TeamPanel
            key={team.id}
            team={team}
            availableStudents={availableStudents}
            busy={busy}
            onAddMember={(teamId, studentId) => void assignMember(teamId, studentId)}
            onRemoveMember={(teamId, studentId) => void unassignMember(teamId, studentId)}
            onDeleteTeam={(teamId) => setConfirmState({ kind: 'team', teamId, teamName: team.name })}
          />
        ))}
      </div>

      <ConfirmDialog
        open={confirmState !== null}
        title={
          confirmState?.kind === 'team' ? `Delete ${confirmState.teamName}?` : 'Delete project?'
        }
        message={
          confirmState?.kind === 'team'
            ? 'Delete this team? Its members will become unassigned.'
            : 'Delete this project and all of its teams? This cannot be undone.'
        }
        confirmLabel={confirmState?.kind === 'team' ? 'Delete team' : 'Delete project'}
        tone="danger"
        busy={busy}
        onConfirm={() => void handleConfirmedDelete()}
        onCancel={() => setConfirmState(null)}
      />

      {reopenOpen && (
        <ReopenProjectDialog
          projectTitle={project.title}
          hasGradeOverrides={project.hasGradeOverrides}
          onSubmit={reopenProjectDetails}
          onClose={() => setReopenOpen(false)}
        />
      )}
    </DashboardLayout>
  );
}
