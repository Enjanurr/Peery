import { ArrowLeft, ListChecks, Pencil, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import Button from '../../components/Button.tsx';
import Card from '../../components/Card.tsx';
import ConfirmDialog from '../../components/ConfirmDialog.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import ProjectForm from '../../components/ProjectForm.tsx';
import StatusBadge from '../../components/StatusBadge.tsx';
import TeamPanel from '../../components/TeamPanel.tsx';
import { useProjectDetail } from '../../hooks/useProjectDetail.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import { formatDateTime } from '../../utils/dates.ts';
import { parsePositiveIntParam } from '../../utils/params.ts';

type PendingConfirm =
  | { kind: 'project' }
  | { kind: 'team'; teamId: number; teamName: string };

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
    removeProject,
    submitNewTeam,
    removeTeam,
    assignMember,
    unassignMember,
  } = useProjectDetail(id);

  const [confirmState, setConfirmState] = useState<PendingConfirm | null>(null);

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

  if (loading && !project) {
    return (
      <DashboardLayout title="Project">
        <p className="mt-4 text-text-muted">Loading project…</p>
      </DashboardLayout>
    );
  }

  if (!project) {
    return (
      <DashboardLayout title="Project">
        <ErrorAlert message={error || 'Project not found.'} onRetry={reload} />
        <Link to="/instructor/projects" className="mt-4 inline-block text-brand-accent hover:underline">
          Back to projects
        </Link>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={project.title}>
      <Link
        to="/instructor/projects"
        className="mt-2 inline-flex items-center gap-1 text-sm text-text-muted hover:text-text-secondary"
      >
        <ArrowLeft className="h-4 w-4" />
        All projects
      </Link>

      {error && <ErrorAlert message={error} onRetry={reload} />}

      {actionError && (
        <p role="alert" className="mt-4 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
          {actionError}
        </p>
      )}

      {/* Details */}
      <Card as="section" padding="sm" className="mt-4">
        {editing ? (
          <ProjectForm
            initial={project}
            submitLabel="Save changes"
            onSubmit={updateProjectDetails}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <StatusBadge start={project.evalStartDate} end={project.evalEndDate} />
              {project.description && (
                <p className="mt-2 text-sm text-text-secondary">{project.description}</p>
              )}
              <p className="mt-2 text-sm text-text-muted">
                Opens {formatDateTime(project.evalStartDate)} · Deadline{' '}
                {formatDateTime(project.evalEndDate)}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <Link
                to={`/instructor/projects/${id}/results`}
                className="inline-flex items-center gap-1 rounded-[var(--radius-control)] bg-surface-elevated px-3 py-1.5 text-sm hover:bg-slate-600"
              >
                <ListChecks className="h-4 w-4" />
                Results
              </Link>
              <Button variant="secondary" size="sm" onClick={() => setEditing(true)} disabled={busy}>
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmState({ kind: 'project' })}
                disabled={busy}
                className="text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Teams */}
      <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-lg font-semibold">
          Teams <span className="text-sm font-normal text-text-muted">({project.teams.length})</span>
        </h2>
        <p className="text-sm text-text-muted">{availableStudents.length} unassigned students</p>
      </div>

      <form onSubmit={(e) => void handleAddTeam(e)} className="mt-3 flex gap-2">
        <input
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          placeholder="New team name"
          maxLength={100}
          aria-label="New team name"
          className="min-w-0 flex-1 rounded-[var(--radius-control)] border border-border-subtle bg-surface-base px-3 py-2 text-text-primary placeholder-slate-500 focus:border-brand-hover focus:outline-none focus:ring-2 focus:ring-brand-hover/40"
        />
        <Button type="submit" disabled={busy || !teamName.trim()}>
          Add team
        </Button>
      </form>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {project.teams.length === 0 && (
          <p className="text-text-muted">No teams yet. Add one above.</p>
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
    </DashboardLayout>
  );
}