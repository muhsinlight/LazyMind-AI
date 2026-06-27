import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useAuthStore } from '@/features/auth/store/authStore';
import { api } from '@/shared/lib/axios';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Mevcut şifre gereklidir'),
    newPassword: z.string().min(6, 'Yeni şifre en az 6 karakter olmalıdır'),
    confirmPassword: z.string().min(1, 'Şifre onayı gereklidir'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Yeni şifreler uyuşmuyor',
    path: ['confirmPassword'],
  });

type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
  });

  const onSubmit = async (data: ChangePasswordInput) => {
    setIsPending(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      const response = await api.patch('/auth/change-password', {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      // Response was already unwrapped by axios interceptor
      setSuccessMessage((response as any)?.message || 'Şifreniz başarıyla değiştirildi.');
      reset();
    } catch (err: any) {
      setErrorMessage(err.message || 'Şifre değiştirilirken bir hata oluştu.');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-display font-semibold text-charcoal-500">
          Profil Ayarları ⚙️
        </h2>
        <p className="text-charcoal-300 text-sm mt-1">
          Hesap bilgilerini yönet ve şifreni güncelle
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* User Card */}
        <div className="lg:col-span-1">
          <div className="glass-card p-6 flex flex-col items-center text-center">
            <div className="w-20 h-20 bg-sage-100 rounded-full flex items-center justify-center text-sage-600 font-semibold text-3xl mb-4 shadow-inner">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <h3 className="text-lg font-semibold text-charcoal-500">{user?.name || 'Kullanıcı'}</h3>
            <p className="text-sm text-charcoal-300 mt-1">{user?.email || ''}</p>
            <div className="w-full border-t border-warm-200 mt-6 pt-4 text-left">
              <span className="inline-block text-xs font-medium px-2 py-0.5 rounded-full bg-warm-200 text-charcoal-400">
                Rol: Standart Kullanıcı
              </span>
            </div>
          </div>
        </div>

        {/* Change Password Form */}
        <div className="lg:col-span-2">
          <div className="glass-card p-8">
            <h3 className="text-lg font-display font-semibold text-charcoal-500 mb-6 flex items-center gap-2">
              <Lock className="w-5 h-5 text-terra-500" />
              Şifre Değiştir
            </h3>

            {/* Notification messages */}
            {successMessage && (
              <div className="bg-sage-50 border border-sage-200 text-sage-700 rounded-lg p-4 mb-6 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-sage-500 shrink-0 mt-0.5" />
                <p className="text-sm">{successMessage}</p>
              </div>
            )}

            {errorMessage && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-6 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <p className="text-sm">{errorMessage}</p>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {/* Current Password */}
              <div>
                <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
                  Mevcut Şifre
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
                  <input
                    type="password"
                    placeholder="Mevcut şifrenizi girin"
                    className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring transition-colors"
                    {...register('currentPassword')}
                  />
                </div>
                {errors.currentPassword && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.currentPassword.message}
                  </p>
                )}
              </div>

              {/* New Password */}
              <div>
                <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
                  Yeni Şifre
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
                  <input
                    type="password"
                    placeholder="En az 6 karakter girin"
                    className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-300 rounded-lg text-sm text-charcoal-500 placeholder:text-charcoal-200 focus-ring transition-colors"
                    {...register('newPassword')}
                  />
                </div>
                {errors.newPassword && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.newPassword.message}
                  </p>
                )}
              </div>

              {/* Confirm New Password */}
              <div>
                <label className="block text-sm font-medium text-charcoal-400 mb-1.5">
                  Yeni Şifre Onayla
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-200" />
                  <input
                    type="password"
                    placeholder="Yeni şifrenizi tekrar girin"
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

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-6 py-2.5 bg-terra-400 hover:bg-terra-500 text-white font-medium rounded-lg text-sm transition-colors focus-ring disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Güncelleniyor...
                    </>
                  ) : (
                    'Şifreyi Güncelle'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
