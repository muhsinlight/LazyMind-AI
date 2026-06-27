import { useEffect, useRef, useCallback } from 'react';
import { socket } from '@/shared/lib/socket';
import { useAuthStore } from '@/features/auth/store/authStore';

/**
 * Manages socket connection lifecycle tied to auth state.
 * Connects when authenticated, disconnects on logout or unmount.
 */
export function useSocket() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isConnectedRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated && !isConnectedRef.current) {
      socket.connect();
      isConnectedRef.current = true;
    }

    return () => {
      if (isConnectedRef.current) {
        socket.disconnect();
        isConnectedRef.current = false;
      }
    };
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
