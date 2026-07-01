import { useEffect, useCallback } from 'react';
import { socket } from '@/shared/lib/socket';
import { useAuthStore } from '@/features/auth/store/authStore';

let activeConnections = 0;

export function useSocket() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (isAuthenticated) {
      activeConnections++;
      if (!socket.connected) {
        socket.connect();
      }

      return () => {
        activeConnections--;
        if (activeConnections <= 0) {
          socket.disconnect();
        }
      };
    }
  }, [isAuthenticated]);

  const subscribe = useCallback(
    <T,>(event: string, handler: (data: T) => void) => {
      socket.on(event, handler as (...args: unknown[]) => void);
      return () => {
        socket.off(event, handler as (...args: unknown[]) => void);
      };
    },
    [],
  );

  return { socket, subscribe };
}
