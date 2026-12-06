import { useCallback } from 'react';
import {
  createEvaluation,
  getCriteria,
  getEvaluation,
  getEvaluationWindow,
  getPendingEvaluations,
  updateEvaluation,
} from '../api/evaluationApi.ts';
import type {
  Criterion,
  Evaluation,
  EvaluationFormValues,
  EvaluationWindow,
  PendingTeammate,
} from '../types/evaluation.ts';
import { useAsyncData } from './useAsyncData.ts';

export interface EvaluateTeammateData {
  evalWindow: EvaluationWindow;
  criteria: Criterion[];
  teammate: PendingTeammate | null;
  evaluation: Evaluation | null;
}

async function loadEvaluateTeammateData(
  projectId: number,
  evaluateeId: number,
): Promise<EvaluateTeammateData> {
  const [evalWindow, criteria, pending] = await Promise.all([
    getEvaluationWindow(projectId),
    getCriteria(projectId),
    getPendingEvaluations(projectId),
  ]);

  const teammate = pending.teammates.find((t) => t.evaluateeId === evaluateeId) ?? null;
  const evaluationId = teammate ? teammate.evaluationId : null;
  const evaluation = evaluationId !== null ? await getEvaluation(evaluationId) : null;

  return { evalWindow, criteria, teammate, evaluation };
}

/**
 * Headless state & submission logic for evaluating a single teammate.
 * Preserves optimistic-lock `version` forwarding on updates.
 */
export function useEvaluateTeammate(projectId: number | null, evaluateeId: number | null) {
  const valid = projectId !== null && evaluateeId !== null;
  const { data, loading, error, reload } = useAsyncData(
    () => loadEvaluateTeammateData(projectId!, evaluateeId!),
    [projectId, evaluateeId],
    { enabled: valid },
  );

  const evaluation = data?.evaluation ?? null;

  const saveEvaluation = useCallback(
    async (values: EvaluationFormValues): Promise<void> => {
      if (projectId === null || evaluateeId === null) return;
      if (evaluation) {
        await updateEvaluation(evaluation.id, { ...values, version: evaluation.version });
      } else {
        await createEvaluation({ projectId, evaluateeId, ...values });
      }
    },
    [projectId, evaluateeId, evaluation],
  );

  return { data, loading, error, reload, saveEvaluation };
}
