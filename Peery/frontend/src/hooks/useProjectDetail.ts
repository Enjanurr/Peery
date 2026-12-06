import { useCallback, useMemo, useState } from 'react';
import {
  addTeamMember,
  createTeam,
  deleteProject,
  deleteTeam,
  getProject,
  listStudents,
  removeTeamMember,
  updateProject,
} from '../api/projectApi.ts';
import type { ProjectPayload } from '../types/project.ts';
import { parseApiError } from '../utils/errors.ts';
import { useAsyncData } from './useAsyncData.ts';

/**
 * Headless data & mutation controller for an instructor's project detail view
 * (project edit/delete, team CRUD, and student roster assignment).
 */
export function useProjectDetail(projectId: number | null) {
  const { data, loading, error, reload } = useAsyncData(
    () => Promise.all([getProject(projectId!), listStudents()]),
    [projectId],
    { enabled: projectId !== null },
  );

  const [editing, setEditing] = useState<boolean>(false);
  const [teamName, setTeamName] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string>('');

  const project = data ? data[0] : null;
  const students = data ? data[1] : null;

  const availableStudents = useMemo(() => {
    if (!project || !students) return [];
    const assignedIds = new Set(project.teams.flatMap((team) => team.members.map((m) => m.id)));
    return students.filter((student) => !assignedIds.has(student.id));
  }, [project, students]);

  /** Runs a mutation, refreshes the page data, and reports success. */
  const run = useCallback(
    async (action: () => Promise<unknown>): Promise<boolean> => {
      setBusy(true);
      setActionError('');
      try {
        await action();
        reload();
        return true;
      } catch (err) {
        setActionError(parseApiError(err).message);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [reload],
  );

  const updateProjectDetails = useCallback(
    async (payload: ProjectPayload): Promise<void> => {
      if (projectId === null) return;
      await updateProject(projectId, payload);
      setEditing(false);
      reload();
    },
    [projectId, reload],
  );

  const removeProject = useCallback(async (): Promise<boolean> => {
    if (projectId === null) return false;
    setBusy(true);
    setActionError('');
    try {
      await deleteProject(projectId);
      return true;
    } catch (err) {
      setActionError(parseApiError(err).message);
      setBusy(false);
      return false;
    }
  }, [projectId]);

  const submitNewTeam = useCallback(async (): Promise<boolean> => {
    if (projectId === null) return false;
    const trimmed = teamName.trim();
    if (!trimmed) return false;
    const ok = await run(() => createTeam(projectId, trimmed));
    if (ok) setTeamName('');
    return ok;
  }, [projectId, teamName, run]);

  const removeTeam = useCallback(
    (teamId: number): Promise<boolean> => {
      if (projectId === null) return Promise.resolve(false);
      return run(() => deleteTeam(projectId, teamId));
    },
    [projectId, run],
  );

  const assignMember = useCallback(
    (teamId: number, studentId: number): Promise<boolean> => {
      if (projectId === null) return Promise.resolve(false);
      return run(() => addTeamMember(projectId, teamId, studentId));
    },
    [projectId, run],
  );

  const unassignMember = useCallback(
    (teamId: number, studentId: number): Promise<boolean> => {
      if (projectId === null) return Promise.resolve(false);
      return run(() => removeTeamMember(projectId, teamId, studentId));
    },
    [projectId, run],
  );

  return {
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
  };
}
