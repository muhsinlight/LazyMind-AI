import { DashboardLayout } from '@/components/DashboardLayout';
import { ScoreGauge } from '@/features/dashboard/components/ScoreGauge';
import { HourlyChart } from '@/features/dashboard/components/HourlyChart';
import { CategoryChart } from '@/features/dashboard/components/CategoryChart';
import { LiveTracker } from '@/features/dashboard/components/LiveTracker';
import { useTodayScore, useTodayActivities } from '@/features/dashboard/hooks/useDashboard';
import { useAuthStore } from '@/features/auth/store/authStore';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { data: score, isLoading: scoreLoading } = useTodayScore();
  const { data: activities, isLoading: activitiesLoading } =
    useTodayActivities();

  const greeting = getGreeting();

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-display font-semibold text-charcoal-500">
          {greeting}, {user?.name?.split(' ')[0] || 'Kullanıcı'} 👋
        </h2>
        <p className="text-charcoal-300 text-sm mt-1">
          Bugünkü verimliliğine bir göz atalım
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

      {/* Category chart */}
      <div className="mt-6">
        <CategoryChart
          activities={activities ?? []}
          isLoading={activitiesLoading}
        />
      </div>
    </DashboardLayout>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Günaydın';
  if (hour < 18) return 'İyi öğleden sonralar';
  return 'İyi akşamlar';
}
