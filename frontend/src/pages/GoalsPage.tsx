import { useState } from 'react';
import { Plus, Target } from 'lucide-react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { GoalCard } from '@/features/goals/components/GoalCard';
import { CreateGoalForm } from '@/features/goals/components/CreateGoalForm';
import { useGoals } from '@/features/goals/hooks/useGoals';

export default function GoalsPage() {
  const [showForm, setShowForm] = useState(false);
  const { data: goals, isLoading, isError } = useGoals();

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-display font-semibold text-charcoal-500">
            Hedeflerim 🎯
          </h2>
          <p className="text-charcoal-300 text-sm mt-1">
            Odaklanma ve limit hedeflerini yönet
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2.5 bg-sage-500 hover:bg-sage-600 text-white font-medium rounded-lg text-sm transition-colors focus-ring"
        >
          <Plus className="w-4 h-4" />
          Yeni Hedef
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="mb-6">
          <CreateGoalForm onClose={() => setShowForm(false)} />
        </div>
      )}

      {/* Goals list */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-card p-5">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 skeleton rounded-lg" />
                <div className="flex-1 space-y-2">
                  <div className="w-16 h-4 skeleton rounded" />
                  <div className="w-24 h-3 skeleton rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="glass-card p-8 text-center">
          <p className="text-red-500 text-sm">
            Hedefler yüklenirken bir hata oluştu
          </p>
        </div>
      ) : goals && goals.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </div>
      ) : (
        <div className="glass-card p-12 text-center">
          <div className="w-14 h-14 bg-warm-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Target className="w-7 h-7 text-charcoal-200" />
          </div>
          <h3 className="text-lg font-display font-medium text-charcoal-400 mb-1">
            Henüz hedef yok
          </h3>
          <p className="text-charcoal-300 text-sm">
            İlk hedefini oluşturarak verimliliğini artırmaya başla!
          </p>
        </div>
      )}
    </DashboardLayout>
  );
}
