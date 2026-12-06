import { useCallback, useMemo, useState } from 'react';
import {
  addTeamMember,
  createTeam,
  deleteProject,
  deleteTeam,
  getProject,
  listStudents,
  removeTeamMember,
  reopenProject,
  updateProject,
} from '../api/projectApi.ts';
import type { Project, ProjectDetail, ProjectPayload } from '../types/project.ts';
import { invalidateCache } from '../utils/apiCache.ts';
import { parseApiError } from '../utils/errors.ts';
import { useAsyncData } from './useAsyncData.ts';

function applyProjectSummary(prev: ProjectDetail, updated: Project): ProjectDetail {
  return {
    ...prev,
    title: updated.title,
    description: updated.description,
    evalStartDate: updated.evalStartDate,
    evalEndDate: updated.evalEndDate,
    teamCount: updated.teamCount,
    studentCount: updated.studentCount,
    openReportCount: updated.openReportCount,
  };
}

/**
 * Headless data & mutation controller for an instructor's project detail view
 * (project edit/reopen/delete, team CRUD, and student roster assignment).
 * Uses in-place state updates and split caching so mutations feel instant.
 */
export function useProjectDetail(projectId: number | null) {
  const projectCacheKey = projectId !== null ? `instructor:project:${projectId}` : undefined;
  const {
    data: project,
    loading: projectLoading,
    error: projectError,
    reload: reloadProject,
    setData: setProject,
  } = useAsyncData(() => getProject(projectId!), [projectId], {
    enabled: projectId !== null,
    cacheKey: projectCacheKey,
  });

  const {
    data: students,
    loading: studentsLoading,
    error: studentsError,
    reload: reloadStudents,
  } = useAsyncData(listStudents, [], {
    enabled: projectId !== null,
    cacheKey: 'instructor:students',
    staleMs: 60_000,
  });

  const [editing, setEditing] = useState<boolean>(false);
  const [teamName, setTeamName] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string>('');

  const loading = projectLoading || studentsLoading;
  const error = projectError || studentsError;

  const reload = useCallback((): void => {
    reloadProject();
    reloadStudents();
  }, [reloadProject, reloadStudents]);

  const availableStudents = useMemo(() => {
    if (!project || !students) return [];
    const assignedIds = new Set(project.teams.flatMap((team) => team.members.map((m) => m.id)));
    return students.filter((student) => !assignedIds.has(student.id));
  }, [project, students]);

  const invalidateRelated = useCallback(
    (includeResults: boolean): void => {
      invalidateCache('instructor:projects');
      invalidateCache('instructor:teams');
      if (includeResults && projectId !== null) {
        invalidateCache(`instructor:results:${projectId}`);
        invalidateCache(`instructor:attribution:${projectId}`);
        invalidateCache(`instructor:gradebook:${projectId}`);
      }
    },
    [projectId],
  );

  /** Runs a mutation with optimistic/in-place state handling. */
  const run = useCallback(
    async <T>(action: () => Promise<T>, onSuccess: (result: T) => void): Promise<boolean> => {
      setBusy(true);
      setActionError('');
      try {
        const result = await action();
        onSuccess(result);
        return true;
      } catch (err) {
        setActionError(parseApiError(err).message);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const updateProjectDetails = useCallback(
    async (payload: ProjectPayload): Promise<void> => {
      if (projectId === null) return;
      const updated = await updateProject(projectId, payload);
      setProject((prev) => (prev ? applyProjectSummary(prev, updated) : prev));
      setEditing(false);
      invalidateRelated(true);
    },
    [projectId, setProject, invalidateRelated],
  );

  const reopenProjectDetails = useCallback(
    async (evalEndDate: string): Promise<void> => {
      if (projectId === null) return;
      const updated = await reopenProject(projectId, evalEndDate);
      setProject((prev) => (prev ? applyProjectSummary(prev, updated) : prev));
      invalidateRelated(true);
    },
    [projectId, setProject, invalidateRelated],
  );

  const removeProject = useCallback(async (): Promise<boolean> => {
    if (projectId === null) return false;
    setBusy(true);
    setActionError('');
    try {
      await deleteProject(projectId);
      setProject(null);
      invalidateRelated(true);
      return true;
    } catch (err) {
      setActionError(parseApiError(err).message);
      setBusy(false);
      return false;
    }
  }, [projectId, setProject, invalidateRelated]);

  const submitNewTeam = useCallback(async (): Promise<boolean> => {
    if (projectId === null) return false;
    const trimmed = teamName.trim();
    if (!trimmed) return false;
    const ok = await run(
      () => createTeam(projectId, trimmed),
      (created) => {
        setTeamName('');
        setProject((prev) => {
          if (!prev) return prev;
          const teams = [...prev.teams, created].sort((a, b) => a.name.localeCompare(b.name));
          return { ...prev, teams, teamCount: teams.length };
        });
        invalidateRelated(true);
      },
    );
    return ok;
  }, [projectId, teamName, run, setProject, invalidateRelated]);

  const removeTeam = useCallback(
    (teamId: number): Promise<boolean> => {
      if (projectId === null) return Promise.resolve(false);
      return run(
        () => deleteTeam(projectId, teamId),
        () => {
          setProject((prev) => {
            if (!prev) return prev;
            const teams = prev.teams.filter((t) => t.id !== teamId);
            const studentCount = teams.reduce((sum, t) => sum + t.members.length, 0);
            return { ...prev, teams, teamCount: teams.length, studentCount };
          });
          invalidateRelated(true);
        },
      );
    },
    [projectId, run, setProject, invalidateRelated],
  );

  const assignMember = useCallback(
    (teamId: number, studentId: number): Promise<boolean> => {
      if (projectId === null) return Promise.resolve(false);
      return run(
        () => addTeamMember(projectId, teamId, studentId),
        (updatedTeam) => {
          setProject((prev) => {
            if (!prev) return prev;
            const teams = prev.teams.map((t) => (t.id === teamId ? updatedTeam : t));
            const studentCount = teams.reduce((sum, t) => sum + t.members.length, 0);
            return { ...prev, teams, studentCount };
          });
          invalidateRelated(true);
        },
      );
    },
    [projectId, run, setProject, invalidateRelated],
  );

  const unassignMember = useCallback(
    (teamId: number, studentId: number): Promise<boolean> => {
      if (projectId === null) return Promise.resolve(false);
      return run(
        () => removeTeamMember(projectId, teamId, studentId),
        () => {
          setProject((prev) => {
            if (!prev) return prev;
            const teams = prev.teams.map((t) =>
              t.id === teamId
                ? { ...t, members: t.members.filter((m) => m.id !== studentId) }
                : t,
            );
            const studentCount = teams.reduce((sum, t) => sum + t.members.length, 0);
            return { ...prev, teams, studentCount };
          });
          invalidateRelated(true);
        },
      );
    },
    [projectId, run, setProject, invalidateRelated],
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
    reopenProjectDetails,
    removeProject,
    submitNewTeam,
    removeTeam,
    assignMember,
    unassignMember,
  };
}
