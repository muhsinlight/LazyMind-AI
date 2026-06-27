import { Target, Trash2, Clock } from 'lucide-react';
import type { Goal } from '@/shared/types';
import { useDeleteGoal } from '../hooks/useGoals';

interface GoalCardProps {
  goal: Goal;
}

export function GoalCard({ goal }: GoalCardProps) {
  const deleteMutation = useDeleteGoal();

  const typeLabel = goal.goalType === 'focus' ? 'Odaklanma' : 'Limit';
  const typeColor =
    goal.goalType === 'focus'
      ? 'bg-sage-100 text-sage-600'
      : 'bg-terra-100 text-terra-600';

  return (
    <div className="glass-card p-5 group">
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${typeColor}`}
          >
            <Target className="w-4.5 h-4.5" />
          </div>
          <div>
            <span
              className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${typeColor} mb-1.5`}
            >
              {typeLabel}
            </span>
            <p className="text-sm font-medium text-charcoal-500">
              {goal.targetApp || goal.category || 'Genel'}
            </p>
            <div className="flex items-center gap-1 mt-1 text-charcoal-300">
              <Clock className="w-3.5 h-3.5" />
              <span className="text-xs">
                {goal.targetValue} dakika / gün
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={() => deleteMutation.mutate(goal.id)}
          disabled={deleteMutation.isPending}
          className="opacity-0 group-hover:opacity-100 p-1.5 text-charcoal-200 hover:text-red-500 hover:bg-red-400/10 rounded-lg transition-all"
          title="Hedefi sil"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
