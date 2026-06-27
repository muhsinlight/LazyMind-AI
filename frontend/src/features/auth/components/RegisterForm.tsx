import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { UserPlus, Mail, Lock, User, Loader2 } from 'lucide-react';
import { registerSchema, type RegisterInput } from '../schemas/auth.schema';
import { useRegister } from '../hooks/useAuth';

export function RegisterForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  });

  const registerMutation = useRegister();

  const onSubmit = (data: RegisterInput) => {
    registerMutation.mutate(data);
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="glass-card p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-sage-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <UserPlus className="w-7 h-7 text-sage-600" />
          </div>
          <h1 className="text-2xl font-display font-semibold text-charcoal-500">
            Hesap Oluştur
          </h1>
          <p className="text-charcoal-300 mt-1 text-sm">
            Verimliliğini takip etmeye başla
          </p>
        </div>

        {/* Error banner */}
        {registerMutation.isError && (
          <div className="bg-red-400/10 border border-red-400/30 rounded-lg p-3 mb-6">
            <p className="text-red-500 text-sm text-center">
              {(registerMutation.error as Error)?.message ||
                'Kayıt olurken bir hata oluştu'}
            </p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Name */}
          <div>
            <label
              htmlFor="register-name"
              className="block text-sm font-medium text-charcoal-400 mb-1.5"
            >
              İsim
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
              <input
                id="register-name"
                type="text"
                placeholder="Adınız"
                className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring transition-colors"
                {...register('name')}
              />
            </div>
            {errors.name && (
              <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="register-email"
              className="block text-sm font-medium text-charcoal-400 mb-1.5"
            >
              E-posta
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
              <input
                id="register-email"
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

          {/* Password */}
          <div>
            <label
              htmlFor="register-password"
              className="block text-sm font-medium text-charcoal-400 mb-1.5"
            >
              Şifre
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
              <input
                id="register-password"
                type="password"
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring transition-colors"
                {...register('password')}
              />
            </div>
            {errors.password && (
              <p className="text-red-500 text-xs mt-1">
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label
              htmlFor="register-confirm"
              className="block text-sm font-medium text-charcoal-400 mb-1.5"
            >
              Şifre Tekrar
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
              <input
                id="register-confirm"
                type="password"
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring transition-colors"
                {...register('confirmPassword')}
              />
            </div>
            {errors.confirmPassword && (
              <p className="text-red-500 text-xs mt-1">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={registerMutation.isPending}
            className="w-full py-2.5 bg-sage-500 hover:bg-sage-600 text-white font-medium rounded-lg text-sm transition-colors focus-ring disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {registerMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Kayıt yapılıyor...
              </>
            ) : (
              'Kayıt Ol'
            )}
          </button>
        </form>

        {/* Footer link */}
        <p className="text-center text-sm text-charcoal-300 mt-6">
          Zaten hesabın var mı?{' '}
          <Link
            to="/login"
            className="text-terra-500 hover:text-terra-600 font-medium transition-colors"
          >
            Giriş Yap
          </Link>
        </p>
      </div>
    </div>
  );
}
