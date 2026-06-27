import { useQuery } from '@tanstack/react-query';
import { fetchTodayScore, fetchTodayActivities } from '../api/dashboard.api';

export function useTodayScore() {
  return useQuery({
    queryKey: ['productivity', 'today'],
    queryFn: fetchTodayScore,
    refetchInterval: 1000 * 60 * 5,
  });
}

export function useTodayActivities() {
  return useQuery({
    queryKey: ['activities', 'today'],
    queryFn: fetchTodayActivities,
    refetchInterval: 1000 * 60 * 2,
  });
}
