import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { LogIn, Mail, Lock, Loader2, KeyRound, ArrowLeft } from 'lucide-react';
import { loginSchema, type LoginInput } from '../schemas/auth.schema';
import { useLogin } from '../hooks/useAuth';
import { api } from '@/shared/lib/axios';

export function LoginForm() {
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login');
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [isForgotPending, setIsForgotPending] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const loginMutation = useLogin();

  const onLoginSubmit = (data: LoginInput) => {
    loginMutation.mutate(data);
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) {
      setForgotError('Please enter your email address.');
      return;
    }
    setIsForgotPending(true);
    setForgotError(null);
    setForgotSuccess(null);
    try {
      const response = await api.post('/auth/forgot-password', { email: resetEmail });
      const msg = (response as any).message || 'Reset code sent.';
      const code = (response as any).code;

      if (code) {
        setForgotSuccess(`${msg} (Test Code: ${code})`);
        setResetCode(code);
      } else {
        setForgotSuccess(msg);
      }

      setTimeout(() => {
        setMode('reset');
        setForgotSuccess(null);
      }, 2000);
    } catch (err: any) {
      setForgotError(err.message || 'An error occurred while sending the code.');
    } finally {
      setIsForgotPending(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetCode) {
      setForgotError('Please enter the reset code.');
      return;
    }
    if (newPassword.length < 6) {
      setForgotError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setForgotError('Passwords do not match.');
      return;
    }
    setIsForgotPending(true);
    setForgotError(null);
    setForgotSuccess(null);
    try {
      await api.post('/auth/reset-password', {
        email: resetEmail,
        code: resetCode,
        newPassword,
      });
      setForgotSuccess('Your password has been reset! Redirecting to login...');

      setTimeout(() => {
        setMode('login');
        setForgotSuccess(null);
        setResetEmail('');
        setResetCode('');
        setNewPassword('');
        setConfirmPassword('');
      }, 2000);
    } catch (err: any) {
      setForgotError(err.message || 'An error occurred while resetting the password.');
    } finally {
      setIsForgotPending(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="glass-card p-8">
        {mode === 'login' && (
          <>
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

            <form onSubmit={handleSubmit(onLoginSubmit)} className="space-y-5">
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-charcoal-400 mb-1.5">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
                  <input
                    id="login-email"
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

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label htmlFor="login-password" className="block text-sm font-medium text-charcoal-400">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setForgotError(null);
                      setForgotSuccess(null);
                    }}
                    className="text-xs text-terra-500 hover:text-terra-600 font-medium transition-colors"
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
          </>
        )}

        {/* FORGOT MODE */}
        {mode === 'forgot' && (
          <>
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

            {forgotError && (
              <div className="bg-red-400/10 border border-red-400/30 rounded-lg p-3 mb-6">
                <p className="text-red-500 text-sm text-center">{forgotError}</p>
              </div>
            )}

            {forgotSuccess && (
              <div className="bg-sage-50 border border-sage-200 rounded-lg p-3 mb-6">
                <p className="text-sage-700 text-sm text-center">{forgotSuccess}</p>
              </div>
            )}

            <form onSubmit={handleSendCode} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="ornek@email.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isForgotPending}
                className="w-full py-2.5 bg-terra-400 hover:bg-terra-500 text-white font-medium rounded-lg text-sm transition-colors focus-ring disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                {isForgotPending ? (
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
              onClick={() => setMode('login')}
              className="mt-6 w-full flex items-center justify-center gap-1.5 text-sm text-charcoal-300 hover:text-charcoal-500 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Login
            </button>
          </>
        )}

        {/* RESET MODE */}
        {mode === 'reset' && (
          <>
            <div className="text-center mb-8">
              <div className="w-14 h-14 bg-terra-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Lock className="w-7 h-7 text-terra-500" />
              </div>
              <h1 className="text-2xl font-display font-semibold text-charcoal-500">
                Set New Password
              </h1>
              <p className="text-charcoal-300 mt-1 text-sm">
                Enter the 6-digit code sent to your email and your new password
              </p>
            </div>

            {forgotError && (
              <div className="bg-red-400/10 border border-red-400/30 rounded-lg p-3 mb-6">
                <p className="text-red-500 text-sm text-center">{forgotError}</p>
              </div>
            )}

            {forgotSuccess && (
              <div className="bg-sage-50 border border-sage-200 rounded-lg p-3 mb-6">
                <p className="text-sage-700 text-sm text-center">{forgotSuccess}</p>
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
                  Reset Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="123456"
                  className="w-full px-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-center tracking-widest text-lg font-semibold text-charcoal-500 placeholder:text-charcoal-200 placeholder:font-normal placeholder:tracking-normal focus-ring transition-colors animate-pulse"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isForgotPending}
                className="w-full py-2.5 bg-terra-400 hover:bg-terra-500 text-white font-medium rounded-lg text-sm transition-colors focus-ring disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                {isForgotPending ? (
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
              onClick={() => {
                setMode('forgot');
                setForgotError(null);
                setForgotSuccess(null);
              }}
              className="mt-6 w-full flex items-center justify-center gap-1.5 text-sm text-charcoal-300 hover:text-charcoal-500 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Go Back
            </button>
          </>
        )}

      </div>
    </div>
  );
}
