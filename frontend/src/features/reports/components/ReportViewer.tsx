import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { Sparkles, Calendar, TrendingUp, Lightbulb } from 'lucide-react';
import type { Report } from '@/shared/types';

interface ReportViewerProps {
  report: Report;
}

export function ReportViewer({ report }: ReportViewerProps) {
  const data = report.reportData;
  const typeLabel =
    report.reportType === 'daily'
      ? 'Günlük'
      : report.reportType === 'weekly'
        ? 'Haftalık'
        : 'Aylık';

  return (
    <div className="glass-card p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-warm-200">
        <div className="w-10 h-10 bg-terra-100 rounded-xl flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-terra-500" />
        </div>
        <div>
          <h3 className="font-display font-semibold text-charcoal-500">
            {typeLabel} Verimlilik Raporu
          </h3>
          <div className="flex items-center gap-1 text-xs text-charcoal-300 mt-0.5">
            <Calendar className="w-3 h-3" />
            {new Date(report.createdAt).toLocaleDateString('tr-TR', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </div>
        </div>
      </div>

      {/* Stats row */}
      {data && (
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-warm-50 rounded-lg p-3 text-center">
            <p className="text-xs text-charcoal-300 mb-1">Toplam Süre</p>
            <p className="text-lg font-display font-semibold text-charcoal-500">
              {data.totalHours}s
            </p>
          </div>
          <div className="bg-warm-50 rounded-lg p-3 text-center">
            <p className="text-xs text-charcoal-300 mb-1">Verimlilik</p>
            <p className="text-lg font-display font-semibold text-sage-600">
              %{data.productivePercentage}
            </p>
          </div>
          <div className="bg-warm-50 rounded-lg p-3 text-center">
            <p className="text-xs text-charcoal-300 mb-1">En Çok</p>
            <p className="text-sm font-display font-semibold text-terra-500 truncate">
              {data.topCategory}
            </p>
          </div>
        </div>
      )}

      {/* AI Report Text — sanitized Markdown */}
      <div className="prose prose-sm max-w-none text-charcoal-400 leading-relaxed">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeSanitize]}
        >
          {report.reportText}
        </ReactMarkdown>
      </div>

      {/* Highlights & Suggestions */}
      {data && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Highlights */}
          {data.highlights && data.highlights.length > 0 && (
            <div className="bg-sage-50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-4 h-4 text-sage-600" />
                <h4 className="text-sm font-semibold text-sage-700">
                  Öne Çıkanlar
                </h4>
              </div>
              <ul className="space-y-2">
                {data.highlights.map((h, i) => (
                  <li
                    key={i}
                    className="text-sm text-charcoal-400 flex items-start gap-2"
                  >
                    <span className="text-sage-400 mt-0.5">•</span>
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Suggestions */}
          {data.suggestions && data.suggestions.length > 0 && (
            <div className="bg-terra-50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb className="w-4 h-4 text-terra-500" />
                <h4 className="text-sm font-semibold text-terra-700">
                  Öneriler
                </h4>
              </div>
              <ul className="space-y-2">
                {data.suggestions.map((s, i) => (
                  <li
                    key={i}
                    className="text-sm text-charcoal-400 flex items-start gap-2"
                  >
                    <span className="text-terra-300 mt-0.5">•</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
