import { DocumentNumberGenerator } from '../../../application/ports/out/DocumentNumberGenerator';

export class InMemoryDocumentNumberGenerator implements DocumentNumberGenerator {
  private readonly counters = new Map<string, number>();

  async nextNumber(prefix: string): Promise<number> {
    const current = this.counters.get(prefix) ?? 0;
    const next = current + 1;
    this.counters.set(prefix, next);
    return next;
  }

  snapshot(): readonly [string, number][] {
    return Array.from(this.counters.entries());
  }

  restore(entries: readonly [string, number][]): void {
    this.counters.clear();
    for (const [k, v] of entries) this.counters.set(k, v);
  }
}
