import { useState } from 'react';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { ForgotPasswordForm } from '@/features/auth/components/ForgotPasswordForm';
import { ResetPasswordForm } from '@/features/auth/components/ResetPasswordForm';

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login');
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');

  return (
    <div className="min-h-screen flex items-center justify-center bg-warm-100 px-4">
      {mode === 'login' && (
        <LoginForm onForgotPassword={() => setMode('forgot')} />
      )}

      {mode === 'forgot' && (
        <ForgotPasswordForm
          onBackToLogin={() => setMode('login')}
          onCodeSent={(email, code) => {
            setResetEmail(email);
            if (code) {
              setResetCode(code);
            }
            setMode('reset');
          }}
        />
      )}

      {mode === 'reset' && (
        <ResetPasswordForm
          email={resetEmail}
          initialCode={resetCode}
          onSuccess={() => {
            setMode('login');
            setResetEmail('');
            setResetCode('');
          }}
          onBackToForgot={() => setMode('forgot')}
        />
      )}
    </div>
  );
}
