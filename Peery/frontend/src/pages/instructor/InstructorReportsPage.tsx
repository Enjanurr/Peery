import { ArrowLeft, ExternalLink, Flag, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { listProjectReports, updateGradingReport } from '../../api/reportApi.ts';
import Button from '../../components/Button.tsx';
import Card from '../../components/Card.tsx';
import ErrorAlert from '../../components/ErrorAlert.tsx';
import ProjectTabs from '../../components/ProjectTabs.tsx';
import SelectField from '../../components/SelectField.tsx';
import { Badge } from '../../components/StatusBadge.tsx';
import TextareaField from '../../components/TextareaField.tsx';
import { useAsyncData } from '../../hooks/useAsyncData.ts';
import DashboardLayout from '../../layouts/DashboardLayout.tsx';
import {
  REPORT_CATEGORY_LABEL,
  REPORT_STATUS_LABEL,
  REPORT_STATUS_TONE,
  type InstructorGradingReport,
  type ReportStatus,
} from '../../types/report.ts';
import { invalidateCache } from '../../utils/apiCache.ts';
import { formatDateTime } from '../../utils/dates.ts';
import { parseApiError } from '../../utils/errors.ts';
import { parsePositiveIntParam } from '../../utils/params.ts';

type StatusFilter = 'ALL' | ReportStatus;

const STATUS_OPTIONS: ReportStatus[] = ['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'];

function ReportCard({
  projectId,
  report,
  onUpdated,
}: {
  projectId: number;
  report: InstructorGradingReport;
  onUpdated: (updated: InstructorGradingReport) => void;
}) {
  const [status, setStatus] = useState<ReportStatus>(report.status);
  const [note, setNote] = useState<string>(report.resolutionNote ?? '');
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [savedFlag, setSavedFlag] = useState<boolean>(false);

  const dirty = status !== report.status || note.trim() !== (report.resolutionNote ?? '');

  const handleSave = async (): Promise<void> => {
    setError('');
    setSavedFlag(false);
    setSaving(true);
    try {
      const updated = await updateGradingReport(projectId, report.id, {
        status,
        resolutionNote: note.trim(),
      });
      onUpdated(updated);
      setStatus(updated.status);
      setNote(updated.resolutionNote ?? '');
      setSavedFlag(true);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const attributionNeedle = report.reportedStudent?.fullName ?? report.reporter.fullName;

  return (
    <Card as="section" padding="md" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={REPORT_STATUS_TONE[report.status]}>
              {REPORT_STATUS_LABEL[report.status]}
            </Badge>
            <span className="rounded-full bg-surface-base px-2.5 py-0.5 text-xs font-medium text-text-primary">
              {REPORT_CATEGORY_LABEL[report.category]}
            </span>
            <span className="text-xs text-text-muted">Team {report.teamName}</span>
          </div>
          <p className="text-sm font-semibold text-text-primary">
            Reported by {report.reporter.fullName}
            {report.reportedStudent ? (
              <>
                {' '}
                <span className="font-normal text-text-muted">regarding</span>{' '}
                {report.reportedStudent.fullName}
              </>
            ) : (
              <span className="font-normal text-text-muted"> · General / whole team concern</span>
            )}
          </p>
          <p className="text-xs text-text-muted">
            Submitted {formatDateTime(report.createdAt)}
            {report.resolvedAt && report.resolvedBy && (
              <>
                {' '}
                · {REPORT_STATUS_LABEL[report.status]} by {report.resolvedBy.fullName} on{' '}
                {formatDateTime(report.resolvedAt)}
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/instructor/projects/${projectId}/attribution?q=${encodeURIComponent(attributionNeedle)}`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-3 py-1.5 text-xs font-semibold text-text-primary transition hover:bg-surface-base"
          >
            Inspect in Attribution
            <ExternalLink className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
          </Link>
          <Link
            to={`/instructor/projects/${projectId}/grades`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-3 py-1.5 text-xs font-semibold text-text-primary transition hover:bg-surface-base"
          >
            Open Gradebook
            <ExternalLink className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <p className="whitespace-pre-wrap rounded-[var(--radius-control)] bg-surface-base px-4 py-3 text-sm text-text-primary">
        {report.description}
      </p>

      <div className="grid gap-4 border-t border-border-muted pt-4 sm:grid-cols-[200px_minmax(0,1fr)]">
        <SelectField
          id={`report-status-${report.id}`}
          label="Status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ReportStatus);
            setSavedFlag(false);
          }}
          disabled={saving}
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {REPORT_STATUS_LABEL[opt]}
            </option>
          ))}
        </SelectField>

        <TextareaField
          id={`report-note-${report.id}`}
          label="Resolution note"
          labelHint="(shown to the reporting student)"
          rows={2}
          maxLength={1000}
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setSavedFlag(false);
          }}
          disabled={saving}
          placeholder="Optional note explaining the review outcome or action taken..."
        />
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-[var(--radius-control)] border border-status-danger/30 bg-status-danger-soft px-3.5 py-2.5 text-sm text-status-danger-ink"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-status-success-ink">
          {savedFlag && !dirty ? 'Review saved.' : ''}
        </span>
        <Button size="sm" onClick={() => void handleSave()} disabled={!dirty || saving} loading={saving}>
          Save review
        </Button>
      </div>
    </Card>
  );
}

function ReportsSkeleton() {
  return (
    <div aria-busy="true" className="mt-6 space-y-4">
      <span className="sr-only">Loading grading reports…</span>
      {[0, 1].map((idx) => (
        <Card key={idx} padding="md" className="space-y-3">
          <div className="h-5 w-48 animate-pulse rounded bg-surface-elevated" />
          <div className="h-16 w-full animate-pulse rounded bg-surface-elevated" />
          <div className="h-10 w-full animate-pulse rounded bg-surface-elevated" />
        </Card>
      ))}
    </div>
  );
}

export default function InstructorReportsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const id = parsePositiveIntParam(projectId);
  const [filter, setFilter] = useState<StatusFilter>('ALL');

  const { data: reports, loading, error, reload, setData } = useAsyncData(
    () => listProjectReports(id!),
    [id],
    {
      enabled: id !== null,
      cacheKey: id !== null ? `instructor:reports:${id}` : undefined,
    },
  );

  if (id === null) {
    return <Navigate to="/instructor/projects" replace />;
  }

  const handleUpdated = (updated: InstructorGradingReport): void => {
    setData((prev) =>
      prev ? prev.map((item) => (item.id === updated.id ? updated : item)) : prev,
    );
    invalidateCache('instructor:projects');
    invalidateCache(`instructor:project:${id}`);
    invalidateCache(`student:evals:${id}`);
    invalidateCache(`student:results:${id}`);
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

  const counts = {
    ALL: reports?.length ?? 0,
    OPEN: reports?.filter((r) => r.status === 'OPEN').length ?? 0,
    UNDER_REVIEW: reports?.filter((r) => r.status === 'UNDER_REVIEW').length ?? 0,
    RESOLVED: reports?.filter((r) => r.status === 'RESOLVED').length ?? 0,
    DISMISSED: reports?.filter((r) => r.status === 'DISMISSED').length ?? 0,
  };

  const openTotal = counts.OPEN + counts.UNDER_REVIEW;
  const visible = (reports ?? []).filter((r) => filter === 'ALL' || r.status === filter);

  return (
    <DashboardLayout
      title="Grading reports"
      subtitle="Review student concerns about unfair, retaliatory, or improper peer evaluations."
      breadcrumb="Instructor workspace  /  Grading reports"
      headerAction={backAction}
    >
      <ProjectTabs projectId={id} active="reports" openReportCount={openTotal} />

      {error && <ErrorAlert message={error} onRetry={reload} className="mt-6" />}

      {loading && !reports ? (
        <ReportsSkeleton />
      ) : reports ? (
        <div className="mt-6 space-y-5">
          <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-status-warning/30 bg-status-warning-soft p-4 text-status-warning-ink">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">Confidential student reports</p>
              <p className="text-[13px]">
                Keep reporter identities private. Any resolution note you save is shown only to the
                student who submitted that report.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter reports by status">
            {(['ALL', ...STATUS_OPTIONS] as const).map((key) => {
              const active = filter === key;
              const label = key === 'ALL' ? 'All' : REPORT_STATUS_LABEL[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-brand bg-brand-soft text-brand-ink'
                      : 'border-border-subtle bg-surface-card text-text-muted hover:bg-surface-base hover:text-text-primary'
                  }`}
                >
                  <span>{label}</span>
                  <span className="tabular-nums opacity-80">({counts[key]})</span>
                </button>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <Card padding="lg" className="flex flex-col items-start gap-2">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-elevated text-text-muted">
                <Flag className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-medium text-text-primary">
                {reports.length === 0 ? 'No grading reports yet' : 'No reports match this filter'}
              </h2>
              <p className="text-sm text-text-muted">
                {reports.length === 0
                  ? 'Reports submitted by students about suspected unfair or improper grading will appear here.'
                  : 'Switch filters above to see reports in other statuses.'}
              </p>
            </Card>
          ) : (
            <div className="space-y-4">
              {visible.map((report) => (
                <ReportCard
                  key={report.id}
                  projectId={id}
                  report={report}
                  onUpdated={handleUpdated}
                />
              ))}
            </div>
          )}
        </div>
      ) : null}
    </DashboardLayout>
  );
}
