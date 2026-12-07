import { DocumentNumberGenerator } from '../../../application/ports/out/DocumentNumberGenerator';
import { KEYS } from './keys';
import { getJSON, setJSON } from './storage';

export class LocalStorageDocumentNumberGenerator implements DocumentNumberGenerator {
  async nextNumber(prefix: string): Promise<number> {
    const counters = getJSON<Record<string, number>>(KEYS.NUMBERS, {});
    const current = counters[prefix] ?? 0;
    const next = current + 1;
    counters[prefix] = next;
    setJSON(KEYS.NUMBERS, counters);
    return next;
  }

  snapshot(): readonly [string, number][] {
    return Object.entries(getJSON<Record<string, number>>(KEYS.NUMBERS, {}));
  }

  restore(entries: readonly [string, number][]): void {
    const counters: Record<string, number> = {};
    for (const [k, v] of entries) counters[k] = v;
    setJSON(KEYS.NUMBERS, counters);
  }
}
