import type { BadgeTone } from '../components/StatusBadge.tsx';
import type { PersonRef } from './grades.ts';

export type ReportCategory =
  | 'UNFAIR_RATING'
  | 'COLLUSION'
  | 'NON_SERIOUS_GRADING'
  | 'CONTRIBUTION_MISMATCH'
  | 'OTHER';

export type ReportStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';

export interface StudentGradingReport {
  id: number;
  projectId: number;
  reportedStudent: PersonRef | null;
  category: ReportCategory;
  description: string;
  status: ReportStatus;
  resolutionNote: string | null;
  createdAt: string;
  updatedAt: string | null;
  resolvedAt: string | null;
}

export interface InstructorGradingReport {
  id: number;
  projectId: number;
  teamName: string;
  reporter: PersonRef;
  reportedStudent: PersonRef | null;
  category: ReportCategory;
  description: string;
  status: ReportStatus;
  resolutionNote: string | null;
  resolvedBy: PersonRef | null;
  createdAt: string;
  updatedAt: string | null;
  resolvedAt: string | null;
}

export interface CreateGradingReportPayload {
  reportedStudentId: number | null;
  category: ReportCategory;
  description: string;
}

export interface UpdateGradingReportPayload {
  status: ReportStatus;
  resolutionNote: string;
}

export const REPORT_CATEGORY_OPTIONS: Array<{ value: ReportCategory; label: string }> = [
  { value: 'UNFAIR_RATING', label: 'Unfair or retaliatory rating' },
  { value: 'COLLUSION', label: 'Suspected collusion / score-trading' },
  { value: 'NON_SERIOUS_GRADING', label: 'Non-serious or random grading' },
  { value: 'CONTRIBUTION_MISMATCH', label: 'Contribution mismatch' },
  { value: 'OTHER', label: 'Other' },
];

export const REPORT_CATEGORY_LABEL: Record<ReportCategory, string> = {
  UNFAIR_RATING: 'Unfair or retaliatory rating',
  COLLUSION: 'Suspected collusion',
  NON_SERIOUS_GRADING: 'Non-serious grading',
  CONTRIBUTION_MISMATCH: 'Contribution mismatch',
  OTHER: 'Other',
};

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  OPEN: 'Open',
  UNDER_REVIEW: 'Under review',
  RESOLVED: 'Resolved',
  DISMISSED: 'Dismissed',
};

export const REPORT_STATUS_TONE: Record<ReportStatus, BadgeTone> = {
  OPEN: 'overdue',
  UNDER_REVIEW: 'pending',
  RESOLVED: 'submitted',
  DISMISSED: 'neutral',
};
