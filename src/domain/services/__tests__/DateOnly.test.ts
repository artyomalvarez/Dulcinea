import { describe, it, expect } from 'vitest';
import { DateOnly } from '../../model';

describe('DateOnly (dominio)', () => {
  it('parsea una fecha ISO YYYY-MM-DD', () => {
    const d = DateOnly.fromISO('2026-12-01');
    expect(d.year).toBe(2026);
    expect(d.month).toBe(12);
    expect(d.day).toBe(1);
    expect(d.toISODate()).toBe('2026-12-01');
  });

  it('today devuelve la fecha local actual', () => {
    const d = DateOnly.today();
    const now = new Date();
    expect(d.year).toBe(now.getFullYear());
    expect(d.month).toBe(now.getMonth() + 1);
    expect(d.day).toBe(now.getDate());
    expect(d.toISODate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('rechaza fechas con formato inválido', () => {
    expect(() => DateOnly.fromISO('12-01-2026')).toThrow();
    expect(() => DateOnly.fromISO('2026-13-01')).toThrow();
    expect(() => DateOnly.fromISO('not-a-date')).toThrow();
  });

  it('compara fechas', () => {
    const a = DateOnly.fromISO('2026-11-01');
    const b = DateOnly.fromISO('2026-12-01');
    const c = DateOnly.fromISO('2026-11-01');
    expect(a.compareTo(b)).toBe(-1);
    expect(b.compareTo(a)).toBe(1);
    expect(a.compareTo(c)).toBe(0);
    expect(a.equals(c)).toBe(true);
    expect(a.equals(b)).toBe(false);
  });
});
