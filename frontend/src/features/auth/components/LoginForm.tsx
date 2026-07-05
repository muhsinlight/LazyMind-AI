import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { LogIn, Mail, Lock, Loader2 } from 'lucide-react';
import { loginSchema, type LoginInput } from '../schemas/auth.schema';
import { useLogin } from '../hooks/useAuth';

interface LoginFormProps {
  onForgotPassword: () => void;
}

export function LoginForm({ onForgotPassword }: LoginFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const loginMutation = useLogin();

  const onSubmit = (data: LoginInput) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="glass-card p-8">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-terra-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <LogIn className="w-7 h-7 text-terra-500" />
          </div>
          <h1 className="text-2xl font-display font-semibold text-charcoal-500">
            Welcome Back
          </h1>
          <p className="text-charcoal-300 mt-1 text-sm">
            Log in to your account and track your productivity
          </p>
        </div>

        {loginMutation.isError && (
          <div className="bg-red-400/10 border border-red-400/30 rounded-lg p-3 mb-6">
            <p className="text-red-500 text-sm text-center">
              {(loginMutation.error as Error)?.message || 'An error occurred while logging in'}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-charcoal-400 mb-1.5">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
              <input
                id="login-email"
                type="email"
                placeholder="user@example.com"
                className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring transition-colors"
                {...register('email')}
              />
            </div>
            {errors.email && (
              <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label htmlFor="login-password" className="block text-sm font-medium text-charcoal-400">
                Password
              </label>
              <button
                type="button"
                onClick={onForgotPassword}
                className="text-xs text-terra-500 hover:text-terra-600 font-medium transition-colors cursor-pointer"
              >
                Forgot Password
              </button>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
              <input
                id="login-password"
                type="password"
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring transition-colors"
                {...register('password')}
              />
            </div>
            {errors.password && (
              <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="w-full py-2.5 bg-terra-400 hover:bg-terra-500 text-white font-medium rounded-lg text-sm transition-colors focus-ring disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            {loginMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Logging in...
              </>
            ) : (
              'Log In'
            )}
          </button>
        </form>

        <p className="text-center text-sm text-charcoal-300 mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="text-terra-500 hover:text-terra-600 font-medium transition-colors">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
