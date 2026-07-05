import { DashboardLayout } from '@/components/DashboardLayout';
import { ScoreGauge } from '@/features/dashboard/components/ScoreGauge';
import { HourlyChart } from '@/features/dashboard/components/HourlyChart';
import { CategoryChart } from '@/features/dashboard/components/CategoryChart';
import { LiveTracker } from '@/features/dashboard/components/LiveTracker';
import { TodayGoalsProgress } from '@/features/dashboard/components/TodayGoalsProgress';
import { useTodayScore, useTodayActivities } from '@/features/dashboard/hooks/useDashboard';
import { useAuthStore } from '@/features/auth/store/authStore';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { data: score, isLoading: scoreLoading } = useTodayScore();
  const { data: activities, isLoading: activitiesLoading } =
    useTodayActivities();

  const greeting = getGreeting();

  return (
    <DashboardLayout>
      <div className="mb-8">
        <h2 className="text-2xl font-display font-semibold text-charcoal-500">
          {greeting}, {user?.name?.split(' ')[0] || 'there'}
        </h2>
        <p className="text-charcoal-300 text-sm mt-1">
          Let's take a look at your productivity today
        </p>
      </div>

      {/* Live Tracker */}
      <div className="mb-6">
        <LiveTracker />
      </div>

      {/* Score + Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Score gauge */}
        <div>
          <ScoreGauge score={score?.score ?? null} isLoading={scoreLoading} />
        </div>

        {/* Hourly chart */}
        <div className="lg:col-span-2">
          <HourlyChart
            activities={activities ?? []}
            isLoading={activitiesLoading}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2">
          <CategoryChart
            activities={activities ?? []}
            isLoading={activitiesLoading}
          />
        </div>
        <div className="lg:col-span-1">
          <TodayGoalsProgress />
        </div>
      </div>
    </DashboardLayout>
  );
}
