import { useCallback } from 'react';
import {
  createEvaluation,
  getEvaluateTeammateView,
  updateEvaluation,
} from '../api/evaluationApi.ts';
import type {
  Criterion,
  Evaluation,
  EvaluationFormValues,
  EvaluationWindow,
  PendingTeammate,
} from '../types/evaluation.ts';
import { invalidateCache } from '../utils/apiCache.ts';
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
  const view = await getEvaluateTeammateView(projectId, evaluateeId);
  return {
    evalWindow: view.window,
    criteria: view.criteria,
    teammate: view.teammate,
    evaluation: view.evaluation,
  };
}

/**
 * Headless state & submission logic for evaluating a single teammate.
 * Uses the single composite endpoint and preserves optimistic-lock `version` forwarding.
 */
export function useEvaluateTeammate(projectId: number | null, evaluateeId: number | null) {
  const valid = projectId !== null && evaluateeId !== null;
  const { data, loading, error, reload } = useAsyncData(
    () => loadEvaluateTeammateData(projectId!, evaluateeId!),
    [projectId, evaluateeId],
    {
      enabled: valid,
      cacheKey: valid ? `student:evaluate:${projectId}:${evaluateeId}` : undefined,
    },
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
      invalidateCache(`student:evaluate:${projectId}:${evaluateeId}`);
      invalidateCache(`student:evals:${projectId}`);
      invalidateCache(`student:results:${projectId}`);
    },
    [projectId, evaluateeId, evaluation],
  );

  return { data, loading, error, reload, saveEvaluation };
}
