import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchReports,
  generateReport,
  type GenerateReportInput,
} from '../api/reports.api';

export function useReports(reportType?: string, page = 1) {
  return useQuery({
    queryKey: ['reports', reportType, page],
    queryFn: () => fetchReports(reportType, page),
  });
}

export function useGenerateReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: GenerateReportInput) => generateReport(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reports'] }),
  });
}
