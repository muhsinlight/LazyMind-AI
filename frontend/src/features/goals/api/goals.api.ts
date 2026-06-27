import { api } from '@/shared/lib/axios';
import type { Goal } from '@/shared/types';

export async function fetchGoals(): Promise<Goal[]> {
  const response = await api.get<Goal[]>('/goals');
  return response.data ?? [];
}

export interface CreateGoalInput {
  goalType: string;
  targetApp?: string;
  category?: string;
  targetValue: number;
}

export async function createGoal(data: CreateGoalInput): Promise<Goal> {
  const response = await api.post<Goal>('/goals', data);
  return response.data;
}

export async function deleteGoal(id: string): Promise<void> {
  await api.delete(`/goals/${id}`);
}
