import { api } from '@/shared/lib/axios';
import type { ProductivityScore, Activity, PaginatedResponse } from '@/shared/types';

export async function fetchTodayScore(): Promise<ProductivityScore | null> {
  const response = await api.get<ProductivityScore>('/productivity/today');
  return response.data;
}

export async function fetchTodayActivities(): Promise<Activity[]> {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const response = await api.get<PaginatedResponse<Activity>>(
    `/activities?startDate=${startOfDay.toISOString()}&limit=500`,
  );
  return response.data?.items ?? [];
}
