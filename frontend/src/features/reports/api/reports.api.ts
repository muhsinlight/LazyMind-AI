import { api } from '@/shared/lib/axios';
import type { Report, PaginatedResponse } from '@/shared/types';

export interface GenerateReportInput {
  reportType: 'daily' | 'weekly' | 'monthly';
  startDate?: string;
  endDate?: string;
}

export async function generateReport(data: GenerateReportInput): Promise<Report> {
  const response = await api.post<Report>('/reports/generate', data);
  return response.data;
}

export async function fetchReports(
  reportType?: string,
  page = 1,
): Promise<PaginatedResponse<Report>> {
  const params = new URLSearchParams();
  if (reportType) params.set('reportType', reportType);
  params.set('page', String(page));
  params.set('limit', '10');

  const response = await api.get<PaginatedResponse<Report>>(
    `/reports?${params.toString()}`,
  );
  return response.data;
}

export async function fetchReport(id: string): Promise<Report> {
  const response = await api.get<Report>(`/reports/${id}`);
  return response.data;
}
