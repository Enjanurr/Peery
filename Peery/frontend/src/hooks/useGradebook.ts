import { useCallback, useState } from 'react';
import { getGradebook, revokeOverride, setOverride } from '../api/gradeApi.ts';
import type { OverrideFormValues } from '../components/OverrideDialog.tsx';
import type { GradebookRow } from '../types/grades.ts';
import { useAsyncData } from './useAsyncData.ts';

export interface GradebookDialogState {
  mode: 'set' | 'revoke';
  row: GradebookRow;
}

/**
 * Headless state & override mutation controller for the instructor gradebook.
 * Keeps append-only override submission, revocation, and audit history cache-busting isolated from table JSX.
 */
export function useGradebook(projectId: number | null) {
  const { data, loading, error, reload } = useAsyncData(
    () => getGradebook(projectId!),
    [projectId],
    { enabled: projectId !== null },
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
      if (dialog.mode === 'set') {
        await setOverride(projectId, dialog.row.studentId, values);
      } else {
        await revokeOverride(projectId, dialog.row.studentId, { reason: values.reason });
      }
      setDialog(null);
      setHistoryVersion((v) => v + 1);
      reload();
    },
    [projectId, dialog, reload],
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
