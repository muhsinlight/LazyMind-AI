import { Target, Trash2, Clock } from 'lucide-react';
import type { Goal } from '@/shared/types';
import { useDeleteGoal } from '../hooks/useGoals';

interface GoalCardProps {
  goal: Goal;
}

export function GoalCard({ goal }: GoalCardProps) {
  const deleteMutation = useDeleteGoal();

  const isFocus = goal.goalType === 'focus';
  const typeLabel = isFocus ? 'Focus' : 'Limit';
  const typeColor = isFocus
    ? 'bg-sage-100 text-sage-600'
    : 'bg-terra-100 text-terra-600';

  const progress = goal.progress || 0;
  const target = goal.targetValue;
  const percentage = Math.min(100, Math.round((progress / target) * 100));

  const isLimitExceeded = !isFocus && progress > target;
  const isFocusAchieved = isFocus && progress >= target;

  const barColor = isFocus
    ? isFocusAchieved
      ? 'bg-sage-500'
      : 'bg-mblue-500'
    : isLimitExceeded
      ? 'bg-red-500'
      : 'bg-sage-500';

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
              {goal.targetApp || goal.category || 'General'}
            </p>
            <div className="flex items-center gap-1 mt-1 text-charcoal-300">
              <Clock className="w-3.5 h-3.5" />
              <span className="text-xs">
                {goal.targetValue} minutes / day
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={() => deleteMutation.mutate(goal.id)}
          disabled={deleteMutation.isPending}
          className="opacity-0 group-hover:opacity-100 p-1.5 text-charcoal-200 hover:text-red-500 hover:bg-red-400/10 rounded-lg transition-all"
          title="Delete goal"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Progress Section */}
      <div className="mt-4 pt-3 border-t border-warm-200/50">
        <div className="flex justify-between items-center text-xs mb-1">
          <span className="text-charcoal-300 font-medium">
            {progress} / {target} mins
          </span>
          <span className={`font-semibold ${isLimitExceeded ? 'text-red-500' : 'text-charcoal-400'}`}>
            {percentage}%
          </span>
        </div>
        <div className="w-full bg-warm-200 h-2 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${barColor}`}
            style={{ width: `${percentage}%` }}
          />
        </div>
        {isLimitExceeded && (
          <p className="text-xs text-red-500 mt-1 font-medium">
            Limit exceeded by {progress - target} minutes!
          </p>
        )}
        {isFocusAchieved && (
          <p className="text-xs text-sage-600 mt-1 font-medium">
            Focus goal achieved! 🎉
          </p>
        )}
      </div>
    </div>
  );
}
