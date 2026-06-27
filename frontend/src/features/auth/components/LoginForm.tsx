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
  
  // Forgot / Reset password state
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [isForgotPending, setIsForgotPending] = useState(false);

  // Standard Login form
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
      setForgotError('Lütfen e-posta adresinizi girin.');
      return;
    }
    setIsForgotPending(true);
    setForgotError(null);
    setForgotSuccess(null);
    try {
      const response = await api.post('/auth/forgot-password', { email: resetEmail });
      const msg = (response as any).message || 'Sıfırlama kodu gönderildi.';
      const code = (response as any).code;
      
      if (code) {
        setForgotSuccess(`${msg} (Test Kodu: ${code})`);
        setResetCode(code); // Pre-fill reset code for convenience in dev
      } else {
        setForgotSuccess(msg);
      }

      setTimeout(() => {
        setMode('reset');
        setForgotSuccess(null);
      }, 2000);
    } catch (err: any) {
      setForgotError(err.message || 'Kod gönderilirken bir hata oluştu.');
    } finally {
      setIsForgotPending(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetCode) {
      setForgotError('Lütfen sıfırlama kodunu girin.');
      return;
    }
    if (newPassword.length < 6) {
      setForgotError('Yeni şifre en az 6 karakter olmalıdır.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setForgotError('Şifreler uyuşmuyor.');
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
      setForgotSuccess('Şifreniz sıfırlandı! Giriş ekranına yönlendiriliyorsunuz...');
      
      setTimeout(() => {
        setMode('login');
        setForgotSuccess(null);
        // Clear form values
        setResetEmail('');
        setResetCode('');
        setNewPassword('');
        setConfirmPassword('');
      }, 2000);
    } catch (err: any) {
      setForgotError(err.message || 'Şifre sıfırlanırken bir hata oluştu.');
    } finally {
      setIsForgotPending(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="glass-card p-8">
        
        {/* LOGIN MODE */}
        {mode === 'login' && (
          <>
            <div className="text-center mb-8">
              <div className="w-14 h-14 bg-terra-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <LogIn className="w-7 h-7 text-terra-500" />
              </div>
              <h1 className="text-2xl font-display font-semibold text-charcoal-500">
                Tekrar Hoşgeldin
              </h1>
              <p className="text-charcoal-300 mt-1 text-sm">
                Hesabına giriş yap ve verimliliğini takip et
              </p>
            </div>

            {loginMutation.isError && (
              <div className="bg-red-400/10 border border-red-400/30 rounded-lg p-3 mb-6">
                <p className="text-red-500 text-sm text-center">
                  {(loginMutation.error as Error)?.message || 'Giriş yapılırken bir hata oluştu'}
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit(onLoginSubmit)} className="space-y-5">
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-charcoal-400 mb-1.5">
                  E-posta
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
                    Şifre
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
                    Şifremi Unuttum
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
                    Giriş yapılıyor...
                  </>
                ) : (
                  'Giriş Yap'
                )}
              </button>
            </form>

            <p className="text-center text-sm text-charcoal-300 mt-6">
              Hesabın yok mu?{' '}
              <Link to="/register" className="text-terra-500 hover:text-terra-600 font-medium transition-colors">
                Kayıt Ol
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
                Şifremi Unuttum
              </h1>
              <p className="text-charcoal-300 mt-1 text-sm">
                Hesap e-postanı girerek şifre sıfırlama kodu talep et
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
                  E-posta Adresi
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
                    Kod Gönderiliyor...
                  </>
                ) : (
                  'Sıfırlama Kodu Gönder'
                )}
              </button>
            </form>

            <button
              onClick={() => setMode('login')}
              className="mt-6 w-full flex items-center justify-center gap-1.5 text-sm text-charcoal-300 hover:text-charcoal-500 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Giriş Ekranına Dön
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
                Yeni Şifre Belirle
              </h1>
              <p className="text-charcoal-300 mt-1 text-sm">
                E-postana gelen 6 haneli kodu ve yeni şifreni gir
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
                  Sıfırlama Kodu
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
                  Yeni Şifre
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 6 karakter"
                    className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
                  Yeni Şifre Onayla
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Şifreyi onayla"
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
                    Şifre Güncelleniyor...
                  </>
                ) : (
                  'Şifreyi Sıfırla'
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
              Geri Dön
            </button>
          </>
        )}

      </div>
    </div>
  );
}
