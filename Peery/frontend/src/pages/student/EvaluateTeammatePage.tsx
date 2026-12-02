import { ArrowLeft } from 'lucide-react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import DeadlineBanner from '../../components/DeadlineBanner.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import EvaluationForm from '../../components/EvaluationForm.tsx';
import { useEvaluateTeammate } from '../../hooks/useEvaluateTeammate.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import type { EvaluationFormValues } from '../../types/evaluation.ts';
import { parsePositiveIntParam } from '../../utils/params.ts';

export default function EvaluateTeammatePage() {
  const params = useParams<{ projectId: string; evaluateeId: string }>();
  const projectId = parsePositiveIntParam(params.projectId);
  const evaluateeId = parsePositiveIntParam(params.evaluateeId);
  const navigate = useNavigate();

  const { data, loading, error, reload, saveEvaluation } = useEvaluateTeammate(
    projectId,
    evaluateeId,
  );

  if (projectId === null || evaluateeId === null) {
    return <Navigate to="/student/projects" replace />;
  }

  const dashboardPath = `/student/projects/${projectId}/evaluations`;
  const back = (
    <Link
      to={dashboardPath}
      className="mt-2 inline-flex items-center gap-1 text-sm text-text-muted hover:text-text-secondary"
    >
      <ArrowLeft className="h-4 w-4" />
      All teammates
    </Link>
  );

  if (loading && !data) {
    return (
      <DashboardLayout title="Evaluate teammate">
        {back}
        <p className="mt-4 text-text-muted">Loading…</p>
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout title="Evaluate teammate">
        {back}
        <ErrorAlert message={error || 'Could not load this evaluation.'} onRetry={reload} />
      </DashboardLayout>
    );
  }

  const { evalWindow, criteria, teammate, evaluation } = data;

  if (!teammate) {
    return (
      <DashboardLayout title="Evaluate teammate">
        {back}
        <p role="alert" className="mt-4 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
          That person is not on your team, so you can't evaluate them.
        </p>
      </DashboardLayout>
    );
  }

  const handleSubmit = async (values: EvaluationFormValues): Promise<void> => {
    await saveEvaluation(values);
    navigate(dashboardPath);
  };

  return (
    <DashboardLayout title={`Evaluate ${teammate.evaluateeName}`}>
      {back}

      {error && <ErrorAlert message={error} onRetry={reload} />}

      <div className="mt-4 space-y-4">
        <DeadlineBanner evalWindow={evalWindow} />
        <EvaluationForm
          key={evaluation?.id ?? 'new'}
          evaluateeName={teammate.evaluateeName}
          criteria={criteria}
          initial={evaluation}
          evalWindow={evalWindow}
          onSubmit={handleSubmit}
        />
      </div>
    </DashboardLayout>
  );
}