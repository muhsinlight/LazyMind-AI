import { useEffect, useState } from 'react';
import { Monitor, Wifi, WifiOff } from 'lucide-react';
import { useSocket } from '@/shared/hooks/useSocket';
import type { LiveActivity } from '../types';

export function LiveTracker() {
  const { subscribe } = useSocket();
  const [current, setCurrent] = useState<LiveActivity | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const unsub1 = subscribe<LiveActivity>('activity:added', (data) => {
      setCurrent(data);
    });

    const unsub2 = subscribe('connect', () => {
      setIsConnected(true);
    });

    const unsub3 = subscribe('disconnect', () => {
      setIsConnected(false);
      setCurrent(null);
    });

    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, [subscribe]);

  return (
    <div className="glass-card p-4">
      <div className="flex items-center gap-3">
        {/* Status indicator */}
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center ${
            isConnected ? 'bg-sage-100' : 'bg-warm-200'
          }`}
        >
          {isConnected ? (
            <Wifi className="w-4 h-4 text-sage-600" />
          ) : (
            <WifiOff className="w-4 h-4 text-charcoal-200" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          {isConnected && current ? (
            <>
              <div className="flex items-center gap-2">
                <Monitor className="w-3.5 h-3.5 text-terra-400 shrink-0" />
                <p className="text-sm font-medium text-charcoal-500 truncate">
                  {current.appName}
                </p>
              </div>
              <p className="text-xs text-charcoal-300 truncate mt-0.5">
                {current.windowTitle}
              </p>
            </>
          ) : (
            <p className="text-sm text-charcoal-300">
              {isConnected ? 'Bağlı — pencere bekleniyor...' : 'İzleyici bağlı değil'}
            </p>
          )}
        </div>

        {/* Live dot */}
        {isConnected && (
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 bg-sage-500 rounded-full animate-pulse" />
            <span className="text-xs text-sage-600 font-medium">Canlı</span>
          </div>
        )}
      </div>
    </div>
  );
}
