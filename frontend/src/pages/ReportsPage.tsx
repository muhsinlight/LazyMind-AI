import { useState } from 'react';
import { FileText, Sparkles, Loader2, Calendar } from 'lucide-react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ReportViewer } from '@/features/reports/components/ReportViewer';
import { useReports, useGenerateReport } from '@/features/reports/hooks/useReports';
import type { Report } from '@/shared/types';

const reportTypes = [
  { value: 'daily', label: '📅 Günlük', description: 'Bugünün özeti' },
  { value: 'weekly', label: '📊 Haftalık', description: 'Son 7 günün analizi' },
  { value: 'monthly', label: '📈 Aylık', description: 'Son 30 günün raporu' },
] as const;

export default function ReportsPage() {
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const { data: reportsData, isLoading } = useReports();
  const generateMutation = useGenerateReport();

  const reports = reportsData?.items ?? [];

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-display font-semibold text-charcoal-500">
          Yapay Zeka Raporları ✨
        </h2>
        <p className="text-charcoal-300 text-sm mt-1">
          Gemini ile oluşturulmuş kişisel verimlilik analizlerin
        </p>
      </div>

      {/* Generate buttons */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {reportTypes.map((type) => (
          <button
            key={type.value}
            onClick={() =>
              generateMutation.mutate(
                { reportType: type.value },
                { onSuccess: (report) => setSelectedReport(report) },
              )
            }
            disabled={generateMutation.isPending}
            className="glass-card p-5 text-left hover:border-terra-300 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-charcoal-500 group-hover:text-terra-500 transition-colors">
                  {type.label}
                </p>
                <p className="text-xs text-charcoal-300 mt-0.5">
                  {type.description}
                </p>
              </div>
              {generateMutation.isPending &&
              generateMutation.variables?.reportType === type.value ? (
                <Loader2 className="w-5 h-5 text-terra-400 animate-spin" />
              ) : (
                <Sparkles className="w-5 h-5 text-charcoal-200 group-hover:text-terra-400 transition-colors" />
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Generate error */}
      {generateMutation.isError && (
        <div className="bg-red-400/10 border border-red-400/30 rounded-lg p-3 mb-6">
          <p className="text-red-500 text-sm text-center">
            Rapor oluşturulurken bir hata oluştu. Yeterli aktivite verisi olduğundan emin olun.
          </p>
        </div>
      )}

      {/* Selected report viewer */}
      {selectedReport && (
        <div className="mb-8">
          <ReportViewer report={selectedReport} />
        </div>
      )}

      {/* Report history */}
      <div>
        <h3 className="text-lg font-display font-semibold text-charcoal-500 mb-4">
          Rapor Geçmişi
        </h3>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-card p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 skeleton rounded-lg" />
                  <div className="space-y-2 flex-1">
                    <div className="w-32 h-3 skeleton" />
                    <div className="w-20 h-3 skeleton" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : reports.length > 0 ? (
          <div className="space-y-3">
            {reports.map((report) => {
              const typeLabel =
                report.reportType === 'daily'
                  ? 'Günlük'
                  : report.reportType === 'weekly'
                    ? 'Haftalık'
                    : 'Aylık';

              return (
                <button
                  key={report.id}
                  onClick={() => setSelectedReport(report)}
                  className={`glass-card p-4 w-full text-left hover:border-terra-300 transition-all ${
                    selectedReport?.id === report.id
                      ? 'border-terra-400 bg-terra-50/30'
                      : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-warm-200 rounded-lg flex items-center justify-center">
                      <FileText className="w-4 h-4 text-charcoal-300" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-charcoal-500">
                        {typeLabel} Rapor
                      </p>
                      <div className="flex items-center gap-1 text-xs text-charcoal-300 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        {new Date(report.createdAt).toLocaleDateString('tr-TR', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="glass-card p-12 text-center">
            <div className="w-14 h-14 bg-warm-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <FileText className="w-7 h-7 text-charcoal-200" />
            </div>
            <h3 className="text-lg font-display font-medium text-charcoal-400 mb-1">
              Henüz rapor yok
            </h3>
            <p className="text-charcoal-300 text-sm">
              Yukarıdaki butonlardan birini kullanarak ilk raporunu oluştur!
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
