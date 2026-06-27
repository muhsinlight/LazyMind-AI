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
        Yeni Hedef Oluştur
      </h3>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Goal Type */}
        <div>
          <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
            Hedef Tipi
          </label>
          <select
            className="w-full px-3 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 focus-ring"
            {...register('goalType')}
          >
            <option value="focus">🌿 Odaklanma (en az X dakika)</option>
            <option value="limit">⏱️ Limit (en fazla X dakika)</option>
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
            Kategori (opsiyonel)
          </label>
          <input
            type="text"
            placeholder="Örn: Kodlama, Sosyal Medya"
            className="w-full px-3 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring"
            {...register('category')}
          />
        </div>

        {/* Target App */}
        <div>
          <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
            Hedef Uygulama (opsiyonel)
          </label>
          <input
            type="text"
            placeholder="Örn: VS Code, Chrome"
            className="w-full px-3 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring"
            {...register('targetApp')}
          />
        </div>

        {/* Target Value */}
        <div>
          <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
            Hedef Değer (dakika / gün)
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

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 border border-warm-300 text-charcoal-400 rounded-lg text-sm font-medium hover:bg-warm-200/60 transition-colors"
          >
            İptal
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
            Oluştur
          </button>
        </div>
      </form>
    </div>
  );
}
