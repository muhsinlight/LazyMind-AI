import { Link } from 'react-router-dom';
import { Target, ArrowRight } from 'lucide-react';
import { useGoals } from '@/features/goals/hooks/useGoals';

export function TodayGoalsProgress() {
  const { data: goals, isLoading, isError } = useGoals();

  const activeGoals = goals?.filter((g) => g.isActive) || [];

  return (
    <div className="glass-card p-6 h-full flex flex-col justify-between">
      <div>
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-base font-display font-semibold text-charcoal-500 flex items-center gap-2">
            <Target className="w-5 h-5 text-sage-500" />
            Today's Goals
          </h3>
          <Link
            to="/goals"
            className="text-xs text-sage-600 hover:text-sage-700 font-medium flex items-center gap-1 transition-colors"
          >
            Manage
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="space-y-2">
                <div className="flex justify-between">
                  <div className="w-16 h-3 skeleton rounded" />
                  <div className="w-8 h-3 skeleton rounded" />
                </div>
                <div className="w-full bg-warm-200 h-1.5 rounded-full" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <p className="text-xs text-red-500 text-center py-4">
            Failed to load goals
          </p>
        ) : activeGoals.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-xs text-charcoal-300 mb-3">No active goals set for today.</p>
            <Link
              to="/goals"
              className="inline-block text-xs font-semibold px-3 py-1.5 bg-sage-500 text-white rounded-lg hover:bg-sage-600 transition-colors"
            >
              Set a Goal
            </Link>
          </div>
        ) : (
          <div className="space-y-4 max-h-[220px] overflow-y-auto pr-1">
            {activeGoals.map((goal) => {
              const progress = goal.progress || 0;
              const target = goal.targetValue;
              const percentage = Math.min(100, Math.round((progress / target) * 100));

              const isFocus = goal.goalType === 'focus';
              const isLimitExceeded = !isFocus && progress > target;

              const barColor = isFocus
                ? progress >= target
                  ? 'bg-sage-500'
                  : 'bg-mblue-500'
                : isLimitExceeded
                  ? 'bg-red-500'
                  : 'bg-sage-500';

              return (
                <div key={goal.id} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-medium text-charcoal-400 truncate max-w-[150px]">
                      {goal.targetApp || goal.category || 'General'}
                    </span>
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                      isFocus 
                        ? 'bg-sage-100/70 text-sage-600' 
                        : 'bg-terra-100/70 text-terra-600'
                    }`}>
                      {isFocus ? 'Focus' : 'Limit'}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-[10px] text-charcoal-300">
                    <span>
                      {progress} / {target} mins
                    </span>
                    <span className={isLimitExceeded ? 'text-red-500 font-semibold' : ''}>
                      {percentage}%
                    </span>
                  </div>

                  <div className="w-full bg-warm-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${barColor}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
