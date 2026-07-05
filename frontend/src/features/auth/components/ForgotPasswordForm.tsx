import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, Loader2, KeyRound, ArrowLeft } from 'lucide-react';
import { forgotPasswordSchema, type ForgotPasswordInput } from '../schemas/auth.schema';
import { useForgotPassword } from '../hooks/useAuth';

interface ForgotPasswordFormProps {
  onBackToLogin: () => void;
  onCodeSent: (email: string, code?: string) => void;
}

export function ForgotPasswordForm({ onBackToLogin, onCodeSent }: ForgotPasswordFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const forgotMutation = useForgotPassword();

  const onSubmit = (data: ForgotPasswordInput) => {
    forgotMutation.mutate(data.email, {
      onSuccess: (response) => {
        onCodeSent(data.email, response.code);
      },
    });
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="glass-card p-8">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-terra-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <KeyRound className="w-7 h-7 text-terra-500" />
          </div>
          <h1 className="text-2xl font-display font-semibold text-charcoal-500">
            Forgot Password
          </h1>
          <p className="text-charcoal-300 mt-1 text-sm">
            Enter your account email to request a password reset code
          </p>
        </div>

        {forgotMutation.isError && (
          <div className="bg-red-400/10 border border-red-400/30 rounded-lg p-3 mb-6">
            <p className="text-red-500 text-sm text-center">
              {(forgotMutation.error as Error)?.message || 'An error occurred while sending the code.'}
            </p>
          </div>
        )}

        {forgotMutation.isSuccess && forgotMutation.data?.code && (
          <div className="bg-sage-50 border border-sage-200 rounded-lg p-3 mb-6">
            <p className="text-sage-700 text-sm text-center">
              Reset code sent! (Test Code: {forgotMutation.data.code})
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label htmlFor="forgot-email" className="block text-sm font-medium text-charcoal-400 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
              <input
                id="forgot-email"
                type="email"
                placeholder="ornek@email.com"
                className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring transition-colors"
                {...register('email')}
              />
            </div>
            {errors.email && (
              <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={forgotMutation.isPending}
            className="w-full py-2.5 bg-terra-400 hover:bg-terra-500 text-white font-medium rounded-lg text-sm transition-colors focus-ring disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            {forgotMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Sending Code...
              </>
            ) : (
              'Send Reset Code'
            )}
          </button>
        </form>

        <button
          onClick={onBackToLogin}
          className="mt-6 w-full flex items-center justify-center gap-1.5 text-sm text-charcoal-300 hover:text-charcoal-500 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Login
        </button>
      </div>
    </div>
  );
}
