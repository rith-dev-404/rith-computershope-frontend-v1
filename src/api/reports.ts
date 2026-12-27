import { http } from '@/lib/http';
import type { PageRequest, PageResponse, Report, ReportPayload } from '@/types';

export interface ReportListParams extends PageRequest {
  saleId?: number;
}

export function listReports(params: ReportListParams): Promise<PageResponse<Report>> {
  return http<PageResponse<Report>>('/reports', {
    query: {
      _page: params.page,
      _limit: params.limit,
      saleId: params.saleId,
    },
  });
}

export function getReport(id: number): Promise<Report> {
  return http<Report>(`/reports/${id}`);
}

export function createReport(payload: ReportPayload): Promise<Report> {
  return http<Report>('/reports', { method: 'POST', body: payload });
}

export function updateReport(id: number, payload: ReportPayload): Promise<Report> {
  return http<Report>(`/reports/${id}`, { method: 'PUT', body: payload });
}

export function deleteReport(id: number): Promise<string> {
  return http<string>(`/reports/${id}`, { method: 'DELETE' });
}
