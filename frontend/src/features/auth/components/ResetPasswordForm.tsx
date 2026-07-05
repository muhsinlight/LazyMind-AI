import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Loader2, ArrowLeft } from 'lucide-react';
import { resetPasswordSchema, type ResetPasswordInput } from '../schemas/auth.schema';
import { useResetPassword } from '../hooks/useAuth';

interface ResetPasswordFormProps {
  email: string;
  initialCode?: string;
  onSuccess: () => void;
  onBackToForgot: () => void;
}

export function ResetPasswordForm({
  email,
  initialCode = '',
  onSuccess,
  onBackToForgot,
}: ResetPasswordFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      code: initialCode,
      newPassword: '',
      confirmPassword: '',
    },
  });

  const resetMutation = useResetPassword();

  const onSubmit = (data: ResetPasswordInput) => {
    resetMutation.mutate(
      {
        email,
        code: data.code,
        newPassword: data.newPassword,
      },
      {
        onSuccess: () => {
          setTimeout(() => {
            onSuccess();
          }, 2000);
        },
      }
    );
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="glass-card p-8">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-terra-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Lock className="w-7 h-7 text-terra-500" />
          </div>
          <h1 className="text-2xl font-display font-semibold text-charcoal-500">
            Set New Password
          </h1>
          <p className="text-charcoal-300 mt-1 text-sm">
            Enter the 6-digit code sent to {email} and your new password
          </p>
        </div>

        {resetMutation.isError && (
          <div className="bg-red-400/10 border border-red-400/30 rounded-lg p-3 mb-6">
            <p className="text-red-500 text-sm text-center">
              {(resetMutation.error as Error)?.message || 'An error occurred while resetting the password.'}
            </p>
          </div>
        )}

        {resetMutation.isSuccess && (
          <div className="bg-sage-50 border border-sage-200 rounded-lg p-3 mb-6">
            <p className="text-sage-700 text-sm text-center">
              Your password has been reset! Redirecting to login...
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label htmlFor="reset-code" className="block text-sm font-medium text-charcoal-400 mb-1.5">
              Reset Code
            </label>
            <input
              id="reset-code"
              type="text"
              maxLength={6}
              placeholder="123456"
              className="w-full px-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-center tracking-widest text-lg font-semibold text-charcoal-500 placeholder:text-charcoal-200 placeholder:font-normal placeholder:tracking-normal focus-ring transition-colors"
              {...register('code')}
            />
            {errors.code && (
              <p className="text-red-500 text-xs mt-1 text-center">{errors.code.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="reset-password" className="block text-sm font-medium text-charcoal-400 mb-1.5">
              New Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
              <input
                id="reset-password"
                type="password"
                placeholder="Min 6 characters"
                className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring transition-colors"
                {...register('newPassword')}
              />
            </div>
            {errors.newPassword && (
              <p className="text-red-500 text-xs mt-1">{errors.newPassword.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="reset-confirm" className="block text-sm font-medium text-charcoal-400 mb-1.5">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
              <input
                id="reset-confirm"
                type="password"
                placeholder="Confirm password"
                className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring transition-colors"
                {...register('confirmPassword')}
              />
            </div>
            {errors.confirmPassword && (
              <p className="text-red-500 text-xs mt-1">{errors.confirmPassword.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={resetMutation.isPending}
            className="w-full py-2.5 bg-terra-400 hover:bg-terra-500 text-white font-medium rounded-lg text-sm transition-colors focus-ring disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            {resetMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Updating Password...
              </>
            ) : (
              'Reset Password'
            )}
          </button>
        </form>

        <button
          onClick={onBackToForgot}
          className="mt-6 w-full flex items-center justify-center gap-1.5 text-sm text-charcoal-300 hover:text-charcoal-500 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Go Back
        </button>
      </div>
    </div>
  );
}
