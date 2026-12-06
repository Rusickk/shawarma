import { useEffect, useRef } from 'react';

export function usePolling(callback: () => Promise<void> | void, intervalMs: number | null) {
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    if (!intervalMs || intervalMs <= 0) return;

    let alive = true;
    const tick = () => {
      if (!alive || document.visibilityState !== 'visible') return;
      void cbRef.current();
    };

    const timer = window.setInterval(tick, intervalMs);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [intervalMs]);
}
