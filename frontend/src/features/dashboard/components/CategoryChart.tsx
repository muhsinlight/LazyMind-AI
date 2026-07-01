import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { Activity } from '@/shared/types';
import type { CategoryData } from '../types';
import { useThemeStore } from '@/shared/store/themeStore';

interface CategoryChartProps {
  activities: Activity[];
  isLoading: boolean;
}

const COLORS = ['#D37B5D', '#8EA885', '#708A9C', '#E5A080', '#587250', '#5A7386', '#B5C7D3'];

function aggregateByCategory(activities: Activity[]): CategoryData[] {
  const catMap = new Map<string, number>();

  for (const activity of activities) {
    const cat = activity.category || 'Uncategorized';
    catMap.set(cat, (catMap.get(cat) || 0) + activity.duration);
  }

  return Array.from(catMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([name, seconds]) => ({
      name,
      value: Math.round(seconds / 60),
    }));
}

export function CategoryChart({ activities, isLoading }: CategoryChartProps) {
  const isDark = useThemeStore((s) => s.theme === 'dark');

  if (isLoading) {
    return (
      <div className="glass-card p-6">
        <div className="w-40 h-4 skeleton mb-4" />
        <div className="w-full h-48 flex items-center justify-center">
          <div className="w-36 h-36 skeleton rounded-full" />
        </div>
      </div>
    );
  }

  const data = aggregateByCategory(activities);

  return (
    <div className="glass-card p-6">
      <h3 className="text-sm font-medium text-charcoal-300 mb-4">
        Category Distribution
      </h3>

      {activities.length === 0 ? (
        <div className="flex items-center justify-center h-48 text-charcoal-200 text-sm">
          No activity data for today yet
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={3}
              dataKey="value"
              stroke="none"
            >
              {data.map((_entry, index) => (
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
              formatter={((value: number) => [`${value} min`, 'Duration']) as never}
            />
            <Legend
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: '12px', color: isDark ? '#C2C9C6' : '#4E524F' }}
            />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
