import { api } from '@/shared/lib/axios';
import type { AuthTokens } from '@/shared/types';
import type { LoginInput, RegisterInput } from '../schemas/auth.schema';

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
