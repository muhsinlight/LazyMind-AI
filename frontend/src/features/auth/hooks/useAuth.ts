import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { loginApi, registerApi } from '../api/auth.api';
import type { LoginInput, RegisterInput } from '../schemas/auth.schema';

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
