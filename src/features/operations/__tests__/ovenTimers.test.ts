import { describe, expect, it } from 'vitest';
import {
  addMinuteToOvenTimer,
  createOvenTimer,
  formatMMSS,
  getPrimaryRunningTimer,
  getTimerRemainingSeconds,
  parseStoredOvenTimers,
  resetOvenTimer,
  tickOvenTimers,
  toggleOvenTimer,
} from '../ovenTimers';

describe('ovenTimers', () => {
  it('calcula el tiempo restante usando endAt aunque pasen minutos sin ticks', () => {
    const start = 1_000_000;
    const timer = createOvenTimer('Torta de Chocolate', 10, start, 't1');
    expect(timer.running).toBe(true);
    expect(timer.endAt).toBe(start + 600_000);

    // Simula haber cerrado el modal durante 4 minutos y 15 segundos (255 s)
    const later = start + 255_000;
    expect(getTimerRemainingSeconds(timer, later)).toBe(345);
    expect(formatMMSS(getTimerRemainingSeconds(timer, later))).toBe('05:45');
  });

  it('congela remainingSeconds al pausar y recalcula endAt al reanudar', () => {
    const t0 = 1_000_000;
    const created = createOvenTimer('Croissants', 5, t0, 't1'); // 300s
    const paused = toggleOvenTimer(created, t0 + 120_000); // quedan 180s
    expect(paused.running).toBe(false);
    expect(paused.endAt).toBeNull();
    expect(paused.remainingSeconds).toBe(180);

    const resumed = toggleOvenTimer(paused, t0 + 200_000);
    expect(resumed.running).toBe(true);
    expect(resumed.endAt).toBe(t0 + 200_000 + 180_000);
  });

  it('marca terminado y reporta etiqueta cuando llega a cero', () => {
    const t0 = 500_000;
    const timer = createOvenTimer('Galletas', 1, t0, 't1'); // 60s
    const tickMid = tickOvenTimers([timer], t0 + 30_000);
    expect(tickMid.finishedLabels).toEqual([]);
    expect(tickMid.nextTimers[0]?.remainingSeconds).toBe(30);

    const tickDone = tickOvenTimers(tickMid.nextTimers, t0 + 61_000);
    expect(tickDone.finishedLabels).toEqual(['Galletas']);
    expect(tickDone.nextTimers[0]?.running).toBe(false);
    expect(tickDone.nextTimers[0]?.remainingSeconds).toBe(0);
    expect(tickDone.nextTimers[0]?.endAt).toBeNull();
  });

  it('suma +1 minuto correctamente y elige el reloj más próximo para el Header', () => {
    const t0 = 100_000;
    const longTimer = createOvenTimer('Pan de masa madre', 25, t0, 'long');
    const shortTimer = createOvenTimer('Brownies', 5, t0, 'short');
    const extendedShort = addMinuteToOvenTimer(shortTimer, t0);

    expect(extendedShort.totalSeconds).toBe(360);
    const primary = getPrimaryRunningTimer([longTimer, extendedShort], t0 + 10_000);
    expect(primary?.timer.id).toBe('short');
    expect(primary?.remainingSeconds).toBe(350);
    expect(primary?.runningCount).toBe(2);

    const reset = resetOvenTimer(extendedShort);
    expect(reset.running).toBe(false);
    expect(reset.remainingSeconds).toBe(360);
  });

  it('migra relojes guardados antiguos sin endAt de forma compatible', () => {
    const t0 = 2_000_000;
    const legacyJson = JSON.stringify([
      { id: 'old-1', label: 'Brioche', totalSeconds: 600, remainingSeconds: 240, running: true },
    ]);
    const parsed = parseStoredOvenTimers(legacyJson, t0);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.endAt).toBe(t0 + 240_000);
  });
});
