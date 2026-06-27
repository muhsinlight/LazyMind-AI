import { io } from 'socket.io-client';
import { useAuthStore } from '@/features/auth/store/authStore';

export const socket = io(import.meta.env.VITE_SOCKET_URL, {
  autoConnect: false,
  auth: (cb) => {
    cb({ token: useAuthStore.getState().accessToken });
  },
});
