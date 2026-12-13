import { describe, expect, it } from 'vitest';
import { getBackupReminderStatus, recordBackupTimestamp, readLastBackupAt } from '../backupReminder';

describe('backupReminder', () => {
  it('no muestra recordatorio en modo servidor (http)', () => {
    const status = getBackupReminderStatus({
      isLocalMode: false,
      lastBackupIso: null,
      hasAnyData: true,
    });
    expect(status.shouldRemind).toBe(false);
    expect(status.reason).toBeNull();
  });

  it('recuerda respaldar en modo local cuando hay datos y nunca se ha descargado respaldo', () => {
    const status = getBackupReminderStatus({
      isLocalMode: true,
      lastBackupIso: null,
      hasAnyData: true,
    });
    expect(status.shouldRemind).toBe(true);
    expect(status.reason).toBe('never');
  });

  it('no recuerda antes de los 7 días y sí recuerda a partir del día 7', () => {
    const t0 = Date.parse('2026-12-01T10:00:00.000Z');
    const sixDaysLater = t0 + 6 * 24 * 60 * 60 * 1000;
    const sevenDaysLater = t0 + 7 * 24 * 60 * 60 * 1000;

    const okStatus = getBackupReminderStatus({
      isLocalMode: true,
      lastBackupIso: '2026-12-01T10:00:00.000Z',
      hasAnyData: true,
      nowMs: sixDaysLater,
    });
    expect(okStatus.shouldRemind).toBe(false);
    expect(okStatus.daysSince).toBe(6);

    const dueStatus = getBackupReminderStatus({
      isLocalMode: true,
      lastBackupIso: '2026-12-01T10:00:00.000Z',
      hasAnyData: true,
      nowMs: sevenDaysLater,
    });
    expect(dueStatus.shouldRemind).toBe(true);
    expect(dueStatus.reason).toBe('overdue');
    expect(dueStatus.daysSince).toBe(7);
  });

  it('guarda y lee la fecha del último respaldo en almacenamiento', () => {
    const map = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };
    const iso = recordBackupTimestamp(Date.parse('2026-12-10T12:00:00.000Z'), fakeStorage);
    expect(readLastBackupAt(fakeStorage)).toBe(iso);
  });
});
