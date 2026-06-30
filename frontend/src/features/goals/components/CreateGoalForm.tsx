import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Loader2 } from 'lucide-react';
import {
  createGoalSchema,
  type CreateGoalFormInput,
} from '../schemas/goal.schema';
import { useCreateGoal } from '../hooks/useGoals';

interface CreateGoalFormProps {
  onClose: () => void;
}

export function CreateGoalForm({ onClose }: CreateGoalFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateGoalFormInput>({
    resolver: zodResolver(createGoalSchema),
    defaultValues: {
      goalType: 'focus',
      targetValue: 60,
    },
  });

  const createMutation = useCreateGoal();

  const onSubmit = (data: CreateGoalFormInput) => {
    createMutation.mutate(data, {
      onSuccess: () => onClose(),
    });
  };

  return (
    <div className="glass-card p-6">
      <h3 className="text-lg font-display font-semibold text-charcoal-500 mb-5">
        Create New Goal
      </h3>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Goal Type */}
        <div>
          <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
            Goal Type
          </label>
          <select
            className="w-full px-3 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 focus-ring"
            {...register('goalType')}
          >
            <option value="focus">🌿 Focus (at least X minutes)</option>
            <option value="limit">⏱️ Limit (at most X minutes)</option>
          </select>
          {errors.goalType && (
            <p className="text-red-500 text-xs mt-1">
              {errors.goalType.message}
            </p>
          )}
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
            Category (optional)
          </label>
          <input
            type="text"
            placeholder="e.g., Coding, Social Media"
            className="w-full px-3 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring"
            {...register('category')}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
            Target App (optional)
          </label>
          <input
            type="text"
            placeholder="e.g., VS Code, Chrome"
            className="w-full px-3 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring"
            {...register('targetApp')}
          />
        </div>

        {/* Target Value */}
        <div>
          <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
            Target Value (minutes / day)
          </label>
          <input
            type="number"
            placeholder="60"
            className="w-full px-3 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring"
            {...register('targetValue', { valueAsNumber: true })}
          />
          {errors.targetValue && (
            <p className="text-red-500 text-xs mt-1">
              {errors.targetValue.message}
            </p>
          )}
        </div>
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 border border-warm-300 text-charcoal-400 rounded-lg text-sm font-medium hover:bg-warm-200/60 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="flex-1 py-2.5 bg-sage-500 hover:bg-sage-600 text-white font-medium rounded-lg text-sm transition-colors focus-ring disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {createMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            Create
          </button>
        </div>
      </form>
    </div>
  );
}
