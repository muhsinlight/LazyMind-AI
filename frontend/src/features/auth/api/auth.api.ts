import { api } from '@/shared/lib/axios';
import type { AuthTokens } from '@/shared/types';
import type { LoginInput, RegisterInput, ResetPasswordInput } from '../schemas/auth.schema';

export async function loginApi(data: LoginInput): Promise<AuthTokens> {
  const response = await api.post<AuthTokens>('/auth/login', data);
  return response.data;
}

export async function registerApi(
  data: Omit<RegisterInput, 'confirmPassword'>,
): Promise<AuthTokens> {
  const response = await api.post<AuthTokens>('/auth/register', data);
  return response.data;
}

export async function forgotPasswordApi(email: string): Promise<{ message: string; code?: string }> {
  const response = await api.post<{ message: string; code?: string }>('/auth/forgot-password', { email });
  return response.data;
}

export async function resetPasswordApi(
  data: Omit<ResetPasswordInput, 'confirmPassword'> & { email: string },
): Promise<{ message: string }> {
  const response = await api.post<{ message: string }>('/auth/reset-password', data);
  return response.data;
}
