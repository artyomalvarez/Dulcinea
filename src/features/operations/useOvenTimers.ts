import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  OvenTimerItem,
  addMinuteToOvenTimer,
  createOvenTimer,
  getPrimaryRunningTimer,
  playOvenBell,
  readOvenTimers,
  resetOvenTimer,
  tickOvenTimers,
  toggleOvenTimer,
  writeOvenTimers,
} from './ovenTimers';

export function useOvenTimers() {
  const [timers, setTimers] = useState<OvenTimerItem[]>(() => readOvenTimers());
  const timersRef = useRef<OvenTimerItem[]>(timers);

  const commitTimers = useCallback((updater: (prev: OvenTimerItem[]) => OvenTimerItem[]) => {
    const next = updater(timersRef.current);
    timersRef.current = next;
    setTimers(next);
    writeOvenTimers(next);
  }, []);

  const syncTick = useCallback(() => {
    const { nextTimers, finishedLabels, changed } = tickOvenTimers(timersRef.current, Date.now());
    if (changed) {
      timersRef.current = nextTimers;
      setTimers(nextTimers);
      writeOvenTimers(nextTimers);
    }
    if (finishedLabels.length > 0) {
      playOvenBell();
      for (const label of finishedLabels) {
        toast.warning(`¡Horno listo! Terminó "${label}".`, { duration: 10000 });
      }
    }
  }, []);

  // Sincronización inicial al montar (por si un reloj venció mientras la app estuvo cerrada)
  useEffect(() => {
    syncTick();
  }, [syncTick]);

  // Vigilancia continua en segundo plano + al volver a la pestaña
  const hasRunning = timers.some((t) => t.running);
  useEffect(() => {
    if (!hasRunning) return;

    const interval = window.setInterval(syncTick, 1000);
    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        syncTick();
      }
    };
    window.addEventListener('focus', syncTick);
    document.addEventListener('visibilitychange', handleResume);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', syncTick);
      document.removeEventListener('visibilitychange', handleResume);
    };
  }, [hasRunning, syncTick]);

  const addTimer = useCallback(
    (label: string, minutes: number) => {
      const nextItem = createOvenTimer(label, minutes, Date.now(), `timer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
      commitTimers((prev) => [nextItem, ...prev]);
    },
    [commitTimers]
  );

  const toggleTimer = useCallback(
    (id: string) => {
      const now = Date.now();
      commitTimers((prev) => prev.map((t) => (t.id === id ? toggleOvenTimer(t, now) : t)));
    },
    [commitTimers]
  );

  const addMinute = useCallback(
    (id: string) => {
      const now = Date.now();
      commitTimers((prev) => prev.map((t) => (t.id === id ? addMinuteToOvenTimer(t, now) : t)));
    },
    [commitTimers]
  );

  const resetTimer = useCallback(
    (id: string) => {
      commitTimers((prev) => prev.map((t) => (t.id === id ? resetOvenTimer(t) : t)));
    },
    [commitTimers]
  );

  const removeTimer = useCallback(
    (id: string) => {
      commitTimers((prev) => prev.filter((t) => t.id !== id));
    },
    [commitTimers]
  );

  const primaryRunning = useMemo(() => getPrimaryRunningTimer(timers), [timers]);

  return {
    timers,
    primaryRunning,
    addTimer,
    toggleTimer,
    addMinute,
    resetTimer,
    removeTimer,
  };
}
