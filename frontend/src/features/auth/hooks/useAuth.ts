import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { loginApi, registerApi, forgotPasswordApi, resetPasswordApi } from '../api/auth.api';
import type { LoginInput, RegisterInput, ResetPasswordInput } from '../schemas/auth.schema';

export function useLogin() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (data: LoginInput) => loginApi(data),
    onSuccess: (response) => {
      setAuth(response.user, response.accessToken);
      navigate('/');
    },
  });
}

export function useRegister() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (data: RegisterInput) => {
      const { confirmPassword: _, ...payload } = data;
      return registerApi(payload);
    },
    onSuccess: (response) => {
      setAuth(response.user, response.accessToken);
      navigate('/');
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) => forgotPasswordApi(email),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (data: Omit<ResetPasswordInput, 'confirmPassword'> & { email: string }) =>
      resetPasswordApi(data),
  });
}
