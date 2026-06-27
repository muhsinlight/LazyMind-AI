import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import type { Activity } from '@/shared/types';
import type { HourlyData } from '../types';

interface HourlyChartProps {
  activities: Activity[];
  isLoading: boolean;
}
function aggregateByHour(activities: Activity[]): HourlyData[] {
  const hourMap = new Map<number, number>();

  // Initialize all hours 0-23
  for (let i = 0; i < 24; i++) {
    hourMap.set(i, 0);
  }

  for (const activity of activities) {
    const hour = new Date(activity.startTime).getHours();
    hourMap.set(hour, (hourMap.get(hour) || 0) + activity.duration);
  }

  return Array.from(hourMap.entries())
    .filter(([h]) => h >= 6 && h <= 23) // Show 6AM - 11PM
    .map(([hour, seconds]) => ({
      hour: `${hour.toString().padStart(2, '0')}:00`,
      minutes: Math.round(seconds / 60),
    }));
}

export function HourlyChart({ activities, isLoading }: HourlyChartProps) {
  if (isLoading) {
    return (
      <div className="glass-card p-6">
        <div className="w-32 h-4 skeleton mb-4" />
        <div className="w-full h-48 skeleton" />
      </div>
    );
  }

  const data = aggregateByHour(activities);

  return (
    <div className="glass-card p-6">
      <h3 className="text-sm font-medium text-charcoal-300 mb-4">
        Saatlik Aktivite
      </h3>

      {activities.length === 0 ? (
        <div className="flex items-center justify-center h-48 text-charcoal-200 text-sm">
          Henüz bugün için aktivite kaydı yok
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={data} barCategoryGap="20%">
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#E8DDD0"
              vertical={false}
            />
            <XAxis
              dataKey="hour"
              tick={{ fontSize: 11, fill: '#7D807E' }}
              axisLine={{ stroke: '#E8DDD0' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#7D807E' }}
              axisLine={false}
              tickLine={false}
              unit=" dk"
            />
            <Tooltip
              contentStyle={{
                background: '#FEFCF9',
                border: '1px solid #E8DDD0',
                borderRadius: '8px',
                fontSize: '13px',
              }}
              formatter={((value: number) => [`${value} dakika`, 'Aktif Süre']) as never}
            />
            <Bar
              dataKey="minutes"
              fill="#D37B5D"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
