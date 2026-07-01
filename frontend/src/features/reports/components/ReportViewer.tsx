import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { Sparkles, Calendar, TrendingUp, Lightbulb, Brain, BarChart2 } from 'lucide-react';
import type { Report } from '@/shared/types';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { useThemeStore } from '@/shared/store/themeStore';

interface ReportViewerProps {
  report: Report;
}

const COLORS = ['#D37B5D', '#8EA885', '#708A9C', '#E5A080', '#587250', '#5A7386', '#B5C7D3'];

export function ReportViewer({ report }: ReportViewerProps) {
  const isDark = useThemeStore((s) => s.theme === 'dark');
  const [activeTab, setActiveTab] = useState<'ai' | 'stats'>('ai');
  const data = report.reportData;
  const typeLabel =
    report.reportType === 'daily'
      ? 'Daily'
      : report.reportType === 'weekly'
        ? 'Weekly'
        : 'Monthly';

  return (
    <div className="glass-card p-6 space-y-6">
      {/* Header with Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-warm-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-terra-100 rounded-xl flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-terra-500" />
          </div>
          <div>
            <h3 className="font-display font-semibold text-charcoal-500">
              {typeLabel} Productivity Report
            </h3>
            <div className="flex items-center gap-1 text-xs text-charcoal-300 mt-0.5">
              <Calendar className="w-3 h-3" />
              {new Date(report.createdAt).toLocaleDateString('en-US', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </div>
          </div>
        </div>

        {/* Segmented Control Tabs */}
        <div className="flex bg-warm-100 p-1 rounded-xl self-start sm:self-center">
          <button
            onClick={() => setActiveTab('ai')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'ai'
                ? 'bg-white dark:bg-warm-50 text-charcoal-500 shadow-sm font-semibold'
                : 'text-charcoal-300 hover:text-charcoal-500'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            AI Review
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'stats'
                ? 'bg-white dark:bg-warm-50 text-charcoal-500 shadow-sm font-semibold'
                : 'text-charcoal-300 hover:text-charcoal-500'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            Quantitative Analysis
          </button>
        </div>
      </div>

      {/* Stats row (Always visible for high level summary) */}
      {data && (
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-warm-50 rounded-lg p-3 text-center">
            <p className="text-xs text-charcoal-300 mb-1">Total Duration</p>
            <p className="text-lg font-display font-semibold text-charcoal-500">
              {data.totalHours}h
            </p>
          </div>
          <div className="bg-warm-50 rounded-lg p-3 text-center">
            <p className="text-xs text-charcoal-300 mb-1">Productivity</p>
            <p className="text-lg font-display font-semibold text-sage-600">
              %{data.productivePercentage}
            </p>
          </div>
          <div className="bg-warm-50 rounded-lg p-3 text-center">
            <p className="text-xs text-charcoal-300 mb-1">Top Category</p>
            <p className="text-sm font-display font-semibold text-terra-500 truncate">
              {data.topCategory}
            </p>
          </div>
        </div>
      )}

      {/* Tab 1: AI Summary Narrative */}
      {activeTab === 'ai' && (
        <div className="space-y-6">
          {/* AI Report Text — sanitized Markdown */}
          <div className="prose prose-sm max-w-none text-charcoal-400 leading-relaxed bg-warm-50/20 p-5 rounded-2xl border border-warm-200/40">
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
                <div className="bg-sage-50/60 border border-sage-200/50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp className="w-4 h-4 text-sage-600" />
                    <h4 className="text-sm font-semibold text-sage-700">
                      Highlights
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
              {data.suggestions && data.suggestions.length > 0 && (
                <div className="bg-terra-50/60 border border-terra-200/50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Lightbulb className="w-4 h-4 text-terra-500" />
                    <h4 className="text-sm font-semibold text-terra-700">
                      Suggestions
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
      )}

      {/* Tab 2: Numerical Statistics & Charts */}
      {activeTab === 'stats' && data && (
        <div className="space-y-6">
          {/* Charts section */}
          {(data.categoryBreakdown || data.trendData) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Category Pie Chart */}
              {data.categoryBreakdown && data.categoryBreakdown.length > 0 && (
                <div className="bg-warm-50/50 border border-warm-200/60 rounded-2xl p-5">
                  <h4 className="text-sm font-semibold text-charcoal-400 mb-4 flex items-center gap-2">
                    <span>📊</span> Category Breakdown (Minutes)
                  </h4>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.categoryBreakdown}
                          cx="50%"
                          cy="45%"
                          innerRadius={55}
                          outerRadius={75}
                          paddingAngle={3}
                          dataKey="minutes"
                          stroke="none"
                        >
                          {data.categoryBreakdown.map((_: any, index: number) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            background: isDark ? '#1C1E1D' : '#FEFCF9',
                            border: isDark ? '1px solid #2F3331' : '1px solid #E8DDD0',
                            borderRadius: '8px',
                            fontSize: '13px',
                          }}
                          itemStyle={{ color: isDark ? '#E2E8E5' : '#2C302E' }}
                          labelStyle={{ color: isDark ? '#9EADA7' : '#7D807E' }}
                          formatter={((value: any) => [`${value} min`, 'Duration']) as any}
                        />
                        <Legend
                          iconType="circle"
                          iconSize={8}
                          layout="horizontal"
                          verticalAlign="bottom"
                          align="center"
                          wrapperStyle={{ fontSize: '11px', color: isDark ? '#C2C9C6' : '#4E524F', paddingTop: '10px' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Trend Line Chart */}
              {data.trendData && data.trendData.length > 0 && (
                <div className="bg-warm-50/50 border border-warm-200/60 rounded-2xl p-5">
                  <h4 className="text-sm font-semibold text-charcoal-400 mb-4 flex items-center gap-2">
                    <span>📈</span> Productivity Trend (Minutes)
                  </h4>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={data.trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#2F3331' : '#E8DDD0'} vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 10, fill: isDark ? '#9EADA7' : '#7D807E' }}
                          axisLine={{ stroke: isDark ? '#2F3331' : '#E8DDD0' }}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 10, fill: isDark ? '#9EADA7' : '#7D807E' }}
                          axisLine={false}
                          tickLine={false}
                          unit=" min"
                        />
                        <Tooltip
                          contentStyle={{
                            background: isDark ? '#1C1E1D' : '#FEFCF9',
                            border: isDark ? '1px solid #2F3331' : '1px solid #E8DDD0',
                            borderRadius: '8px',
                            fontSize: '13px',
                          }}
                          itemStyle={{ color: isDark ? '#E2E8E5' : '#2C302E' }}
                          labelStyle={{ color: isDark ? '#9EADA7' : '#7D807E' }}
                          formatter={((value: any) => [`${value} min`, 'Duration']) as any}
                        />
                        <Line
                          type="monotone"
                          dataKey="minutes"
                          stroke={isDark ? '#E88358' : '#D37B5D'}
                          strokeWidth={2}
                          dot={{ r: 3, stroke: isDark ? '#1C1E1D' : '#FEFCF9', strokeWidth: 1.5, fill: isDark ? '#E88358' : '#D37B5D' }}
                          activeDot={{ r: 5 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* App Breakdown progress-bars */}
          {data.appBreakdown && data.appBreakdown.length > 0 && (
            <div className="bg-warm-50/50 border border-warm-200/60 rounded-2xl p-5">
              <h4 className="text-sm font-semibold text-charcoal-400 mb-4 flex items-center gap-2">
                <span>💻</span> Most Used Applications (Report Period)
              </h4>
              <div className="space-y-4">
                {data.appBreakdown.map((app, index) => {
                  const maxMinutes = data.appBreakdown?.[0]?.minutes || 1;
                  const pct = Math.round((app.minutes / maxMinutes) * 100);
                  return (
                    <div key={app.name} className="flex items-center gap-4">
                      <span className="w-6 text-center font-display text-sm font-bold text-charcoal-200">
                        #{index + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-semibold text-charcoal-500 truncate max-w-[200px]">
                            {app.name}
                          </span>
                          <div className="text-charcoal-300">
                            <span className="bg-warm-200 text-charcoal-400 text-[10px] px-1.5 py-0.5 rounded-full mr-2 font-medium">
                              {app.category}
                            </span>
                            <strong>{app.minutes} min</strong>
                          </div>
                        </div>
                        <div className="w-full bg-warm-100 h-2 rounded-full overflow-hidden">
                          <div 
                            className="bg-sage-500 h-full rounded-full" 
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
