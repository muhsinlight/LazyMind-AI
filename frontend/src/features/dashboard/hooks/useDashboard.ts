import { useQuery } from '@tanstack/react-query';
import { fetchTodayScore, fetchTodayActivities } from '../api/dashboard.api';

export function useTodayScore() {
  return useQuery({
    queryKey: ['productivity', 'today'],
    queryFn: fetchTodayScore,
    refetchInterval: 1000 * 60 * 5, // refresh every 5 minutes
  });
}

export function useTodayActivities() {
  return useQuery({
    queryKey: ['activities', 'today'],
    queryFn: fetchTodayActivities,
    refetchInterval: 1000 * 60 * 2, // refresh every 2 minutes
  });
}
