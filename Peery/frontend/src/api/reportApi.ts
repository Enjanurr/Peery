import axiosClient from './axiosClient.ts';
import type {
  CreateGradingReportPayload,
  InstructorGradingReport,
  StudentGradingReport,
  UpdateGradingReportPayload,
} from '../types/report.ts';

export const listMyReports = (projectId: number): Promise<StudentGradingReport[]> =>
  axiosClient
    .get<StudentGradingReport[]>(`/student/projects/${projectId}/reports`)
    .then((res) => res.data);

export const createGradingReport = (
  projectId: number,
  payload: CreateGradingReportPayload,
): Promise<StudentGradingReport> =>
  axiosClient
    .post<StudentGradingReport>(`/student/projects/${projectId}/reports`, payload)
    .then((res) => res.data);

export const listProjectReports = (projectId: number): Promise<InstructorGradingReport[]> =>
  axiosClient
    .get<InstructorGradingReport[]>(`/instructor/projects/${projectId}/reports`)
    .then((res) => res.data);

export const updateGradingReport = (
  projectId: number,
  reportId: number,
  payload: UpdateGradingReportPayload,
): Promise<InstructorGradingReport> =>
  axiosClient
    .patch<InstructorGradingReport>(`/instructor/projects/${projectId}/reports/${reportId}`, payload)
    .then((res) => res.data);
