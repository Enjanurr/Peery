import { Flag, MessageSquareText } from 'lucide-react';
import {
  REPORT_CATEGORY_LABEL,
  REPORT_STATUS_LABEL,
  REPORT_STATUS_TONE,
  type StudentGradingReport,
} from '../types/report.ts';
import { formatDateTime } from '../utils/dates.ts';
import Button from './Button.tsx';
import Card from './Card.tsx';
import { Badge } from './StatusBadge.tsx';

interface StudentReportsSectionProps {
  reports: StudentGradingReport[];
  canReport: boolean;
  onOpenReport: () => void;
}

export default function StudentReportsSection({
  reports,
  canReport,
  onOpenReport,
}: StudentReportsSectionProps) {
  if (!canReport && reports.length === 0) {
    return null;
  }

  return (
    <Card as="section" padding="md" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="text-lg font-medium text-text-primary">Grading concerns &amp; reports</h2>
          <p className="text-sm text-text-muted">
            Suspect unfair, retaliatory, or careless grading? Report it privately to your instructor.
          </p>
        </div>
        {canReport && (
          <Button variant="secondary" size="sm" onClick={onOpenReport}>
            <Flag className="h-4 w-4" aria-hidden="true" />
            Report grading concern
          </Button>
        )}
      </div>

      {reports.length > 0 && (
        <ul className="space-y-3 border-t border-border-muted pt-4">
          {reports.map((report) => (
            <li
              key={report.id}
              className="space-y-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-base px-4 py-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={REPORT_STATUS_TONE[report.status]}>
                    {REPORT_STATUS_LABEL[report.status]}
                  </Badge>
                  <span className="text-xs font-semibold text-text-primary">
                    {REPORT_CATEGORY_LABEL[report.category]}
                  </span>
                  {report.reportedStudent && (
                    <span className="text-xs text-text-muted">
                      · Regarding {report.reportedStudent.fullName}
                    </span>
                  )}
                </div>
                <span className="text-xs text-text-muted">
                  Submitted {formatDateTime(report.createdAt)}
                </span>
              </div>

              <p className="whitespace-pre-wrap text-sm text-text-primary">{report.description}</p>

              {report.resolutionNote && (
                <div className="mt-2 flex items-start gap-2 rounded-[var(--radius-control)] border border-border-brand bg-brand-soft px-3 py-2.5 text-xs text-brand-ink">
                  <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <div className="space-y-0.5">
                    <p className="font-semibold">
                      Instructor note
                      {report.resolvedAt ? ` · ${formatDateTime(report.resolvedAt)}` : ''}
                    </p>
                    <p className="whitespace-pre-wrap">{report.resolutionNote}</p>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
