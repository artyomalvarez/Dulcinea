export interface OvenTimerItem {
  id: string;
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  /** Epoch ms en el que termina el reloj cuando está corriendo; null si está en pausa o terminado. */
  endAt: number | null;
}

export const TIMERS_KEY = 'dulcinea_oven_timers_v1';

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function defaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function formatMMSS(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getTimerRemainingSeconds(timer: OvenTimerItem, nowMs = Date.now()): number {
  if (!timer.running || timer.endAt === null) {
    return Math.max(0, timer.remainingSeconds);
  }
  return Math.max(0, Math.ceil((timer.endAt - nowMs) / 1000));
}

export function createOvenTimer(
  label: string,
  minutes: number,
  nowMs = Date.now(),
  id = `timer-${nowMs}`
): OvenTimerItem {
  const safeMinutes = Math.max(1, Math.round(minutes));
  const totalSeconds = safeMinutes * 60;
  return {
    id,
    label: label.trim() || 'Tanda de horno',
    totalSeconds,
    remainingSeconds: totalSeconds,
    running: true,
    endAt: nowMs + totalSeconds * 1000,
  };
}

export function toggleOvenTimer(timer: OvenTimerItem, nowMs = Date.now()): OvenTimerItem {
  if (timer.running) {
    return {
      ...timer,
      remainingSeconds: getTimerRemainingSeconds(timer, nowMs),
      running: false,
      endAt: null,
    };
  }
  const nextRemaining = timer.remainingSeconds > 0 ? timer.remainingSeconds : timer.totalSeconds;
  return {
    ...timer,
    remainingSeconds: nextRemaining,
    running: true,
    endAt: nowMs + nextRemaining * 1000,
  };
}

export function addMinuteToOvenTimer(timer: OvenTimerItem, nowMs = Date.now()): OvenTimerItem {
  if (timer.running && timer.endAt !== null) {
    const nextEndAt = Math.max(nowMs, timer.endAt) + 60_000;
    return {
      ...timer,
      totalSeconds: timer.totalSeconds + 60,
      endAt: nextEndAt,
      remainingSeconds: Math.max(0, Math.ceil((nextEndAt - nowMs) / 1000)),
    };
  }
  return {
    ...timer,
    totalSeconds: timer.totalSeconds + 60,
    remainingSeconds: timer.remainingSeconds + 60,
    endAt: null,
  };
}

export function resetOvenTimer(timer: OvenTimerItem): OvenTimerItem {
  return {
    ...timer,
    remainingSeconds: timer.totalSeconds,
    running: false,
    endAt: null,
  };
}

export function tickOvenTimers(
  timers: OvenTimerItem[],
  nowMs = Date.now()
): { nextTimers: OvenTimerItem[]; finishedLabels: string[]; changed: boolean } {
  const finishedLabels: string[] = [];
  let changed = false;

  const nextTimers = timers.map((t) => {
    if (!t.running) return t;
    const endAt = t.endAt ?? nowMs + Math.max(0, t.remainingSeconds) * 1000;
    const rem = Math.max(0, Math.ceil((endAt - nowMs) / 1000));

    if (rem <= 0) {
      finishedLabels.push(t.label);
      changed = true;
      return {
        ...t,
        remainingSeconds: 0,
        running: false,
        endAt: null,
      };
    }

    if (t.remainingSeconds !== rem || t.endAt !== endAt) {
      changed = true;
      return {
        ...t,
        remainingSeconds: rem,
        endAt,
      };
    }

    return t;
  });

  return { nextTimers, finishedLabels, changed };
}

export function getPrimaryRunningTimer(
  timers: OvenTimerItem[],
  nowMs = Date.now()
): { timer: OvenTimerItem; remainingSeconds: number; runningCount: number } | null {
  const running = timers.filter((t) => t.running);
  const [first] = running;
  if (!first) return null;

  let bestTimer = first;
  let bestRemaining = getTimerRemainingSeconds(first, nowMs);

  for (let i = 1; i < running.length; i += 1) {
    const candidate = running[i];
    if (!candidate) continue;
    const rem = getTimerRemainingSeconds(candidate, nowMs);
    if (rem < bestRemaining) {
      bestTimer = candidate;
      bestRemaining = rem;
    }
  }

  return {
    timer: bestTimer,
    remainingSeconds: bestRemaining,
    runningCount: running.length,
  };
}

export function parseStoredOvenTimers(raw: string | null, nowMs = Date.now()): OvenTimerItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const normalized: OvenTimerItem[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const item = entry as Partial<OvenTimerItem>;
      if (typeof item.id !== 'string' || typeof item.label !== 'string') continue;
      const totalSeconds = typeof item.totalSeconds === 'number' && item.totalSeconds > 0 ? item.totalSeconds : 60;
      const remainingSeconds =
        typeof item.remainingSeconds === 'number' && item.remainingSeconds >= 0
          ? item.remainingSeconds
          : totalSeconds;
      const running = Boolean(item.running);
      const endAt =
        typeof item.endAt === 'number'
          ? item.endAt
          : running && remainingSeconds > 0
            ? nowMs + remainingSeconds * 1000
            : null;
      normalized.push({
        id: item.id,
        label: item.label,
        totalSeconds,
        remainingSeconds,
        running: running && endAt !== null,
        endAt,
      });
    }
    return normalized;
  } catch {
    return [];
  }
}

export function readOvenTimers(storage: StorageLike | null = defaultStorage(), nowMs = Date.now()): OvenTimerItem[] {
  if (!storage) return [];
  try {
    return parseStoredOvenTimers(storage.getItem(TIMERS_KEY), nowMs);
  } catch {
    return [];
  }
}

export function writeOvenTimers(timers: OvenTimerItem[], storage: StorageLike | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(TIMERS_KEY, JSON.stringify(timers));
  } catch {
    // Almacenamiento restringido
  }
}

export function playOvenBell(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [0, 0.25, 0.5].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.18, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.22);
    });
  } catch {
    // Audio bloqueado por el navegador
  }
}
