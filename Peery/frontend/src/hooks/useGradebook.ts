import { useCallback, useState } from 'react';
import { getGradebook, revokeOverride, setOverride } from '../api/gradeApi.ts';
import type { OverrideFormValues } from '../components/OverrideDialog.tsx';
import type { GradeOverride, GradebookRow } from '../types/grades.ts';
import { invalidateCache } from '../utils/apiCache.ts';
import { useAsyncData } from './useAsyncData.ts';

export interface GradebookDialogState {
  mode: 'set' | 'revoke';
  row: GradebookRow;
}

function applyOverrideToRow(row: GradebookRow, saved: GradeOverride): GradebookRow {
  const overridden = saved.action === 'SET';
  return {
    ...row,
    overridden,
    overridePercent: overridden ? saved.overridePercent : null,
    finalPercent: overridden ? saved.overridePercent : row.computedPercent,
    overriddenAt: overridden ? saved.createdAt : null,
    overrideReason: overridden ? saved.reason : null,
  };
}

/**
 * Headless state & override mutation controller for the instructor gradebook.
 * Updates the affected row in place after a successful override or revocation.
 */
export function useGradebook(projectId: number | null) {
  const { data, loading, error, reload, setData } = useAsyncData(
    () => getGradebook(projectId!),
    [projectId],
    {
      enabled: projectId !== null,
      cacheKey: projectId !== null ? `instructor:gradebook:${projectId}` : undefined,
    },
  );

  const [dialog, setDialog] = useState<GradebookDialogState | null>(null);
  const [historyFor, setHistoryFor] = useState<number | null>(null);
  const [historyVersion, setHistoryVersion] = useState<number>(0);

  const closed = data?.evaluationState === 'CLOSED';

  const openDialog = useCallback((mode: 'set' | 'revoke', row: GradebookRow): void => {
    setDialog({ mode, row });
  }, []);

  const closeDialog = useCallback((): void => {
    setDialog(null);
  }, []);

  const toggleHistory = useCallback((studentId: number): void => {
    setHistoryFor((current) => (current === studentId ? null : studentId));
  }, []);

  const submitOverride = useCallback(
    async (values: OverrideFormValues): Promise<void> => {
      if (projectId === null || !dialog) return;
      const targetStudentId = dialog.row.studentId;
      const saved =
        dialog.mode === 'set'
          ? await setOverride(projectId, targetStudentId, values)
          : await revokeOverride(projectId, targetStudentId, { reason: values.reason });

      setData((prev) =>
        prev
          ? {
              ...prev,
              rows: prev.rows.map((r) =>
                r.studentId === targetStudentId ? applyOverrideToRow(r, saved) : r,
              ),
            }
          : prev,
      );
      invalidateCache(`instructor:project:${projectId}`);
      invalidateCache(`student:results:${projectId}`);
      setDialog(null);
      setHistoryVersion((v) => v + 1);
    },
    [projectId, dialog, setData],
  );

  return {
    data,
    loading,
    error,
    reload,
    closed,
    dialog,
    openDialog,
    closeDialog,
    historyFor,
    historyVersion,
    toggleHistory,
    submitOverride,
  };
}
