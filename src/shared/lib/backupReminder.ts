export const LAST_BACKUP_AT_KEY = 'dulcinea_last_backup_at_v1';
export const BACKUP_OVERDUE_DAYS = 7;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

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

export function readLastBackupAt(storage: StorageLike | null = defaultStorage()): string | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(LAST_BACKUP_AT_KEY);
    return raw && raw.trim() !== '' ? raw : null;
  } catch {
    return null;
  }
}

export function recordBackupTimestamp(
  nowMs = Date.now(),
  storage: StorageLike | null = defaultStorage()
): string {
  const iso = new Date(nowMs).toISOString();
  if (storage) {
    try {
      storage.setItem(LAST_BACKUP_AT_KEY, iso);
    } catch {
      // Almacenamiento restringido
    }
  }
  return iso;
}

export interface BackupReminderStatus {
  shouldRemind: boolean;
  reason: 'never' | 'overdue' | null;
  daysSince: number | null;
}

export function getBackupReminderStatus(params: {
  isLocalMode: boolean;
  lastBackupIso: string | null;
  hasAnyData: boolean;
  nowMs?: number;
  thresholdDays?: number;
}): BackupReminderStatus {
  const {
    isLocalMode,
    lastBackupIso,
    hasAnyData,
    nowMs = Date.now(),
    thresholdDays = BACKUP_OVERDUE_DAYS,
  } = params;

  if (!isLocalMode) {
    return { shouldRemind: false, reason: null, daysSince: null };
  }

  if (!lastBackupIso) {
    return {
      shouldRemind: hasAnyData,
      reason: hasAnyData ? 'never' : null,
      daysSince: null,
    };
  }

  const parsedMs = Date.parse(lastBackupIso);
  if (Number.isNaN(parsedMs)) {
    return {
      shouldRemind: hasAnyData,
      reason: hasAnyData ? 'never' : null,
      daysSince: null,
    };
  }

  const daysSince = Math.max(0, Math.floor((nowMs - parsedMs) / MS_PER_DAY));
  if (daysSince >= thresholdDays) {
    return { shouldRemind: true, reason: 'overdue', daysSince };
  }

  return { shouldRemind: false, reason: null, daysSince };
}
