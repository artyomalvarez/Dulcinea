import { Id } from '../../../domain/model';
import { migrateFromStoreV1IfNeeded, getJSON, setJSON } from './storage';

/**
 * Repositorio sobre localStorage. Lee/escribe todo el arreglo de su clave en
 * cada operación. Migra del store v1 de Zustand la primera vez (ADR-006).
 */
export abstract class LocalStorageRepository<T extends { readonly id: Id }> {
  constructor(protected readonly key: string) {
    migrateFromStoreV1IfNeeded();
  }

  async getAll(): Promise<T[]> {
    return getJSON<T[]>(this.key, []);
  }

  async getById(id: Id): Promise<T | null> {
    const all = await this.getAll();
    return all.find((item) => item.id === id) ?? null;
  }

  async save(item: T): Promise<void> {
    const all = await this.getAll();
    const exists = all.findIndex((i) => i.id === item.id);
    const updated =
      exists >= 0 ? all.map((i) => (i.id === item.id ? item : i)) : [...all, item];
    setJSON(this.key, updated);
  }

  async delete(id: Id): Promise<void> {
    const all = await this.getAll();
    setJSON(this.key, all.filter((i) => i.id !== id));
  }

  snapshot(): readonly T[] {
    return getJSON<T[]>(this.key, []);
  }

  restore(items: readonly T[]): void {
    setJSON(this.key, items);
  }
}
