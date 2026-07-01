import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useSocket } from '@/shared/hooks/useSocket';
import { fetchTodayScore, fetchTodayActivities } from '../api/dashboard.api';

export function useTodayScore() {
  return useQuery({
    queryKey: ['productivity', 'today'],
    queryFn: fetchTodayScore,
  });
}

export function useTodayActivities() {
  const queryClient = useQueryClient();
  const { subscribe } = useSocket();

  useEffect(() => {
    const handleActivityAdded = (data: any) => {
      // Differentiate persistent activity from live tracker updates.
      // Persisted activities contain fields like id, startTime, or duration.
      if (data && (data.id || data.startTime || data.duration !== undefined)) {
        queryClient.invalidateQueries({ queryKey: ['activities', 'today'] });
        queryClient.invalidateQueries({ queryKey: ['productivity', 'today'] });
      }
    };

    const handleBatchAdded = () => {
      queryClient.invalidateQueries({ queryKey: ['activities', 'today'] });
      queryClient.invalidateQueries({ queryKey: ['productivity', 'today'] });
    };

    const unsubAdded = subscribe('activity:added', handleActivityAdded);
    const unsubBatch = subscribe('activity:batch_added', handleBatchAdded);

    return () => {
      unsubAdded();
      unsubBatch();
    };
  }, [subscribe, queryClient]);

  return useQuery({
    queryKey: ['activities', 'today'],
    queryFn: fetchTodayActivities,
  });
}
