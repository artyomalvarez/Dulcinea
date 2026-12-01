import { Id } from '../../../domain/model';

/**
 * Repositorio en memoria genérico. Todas las entidades tienen un campo `id`.
 * Usado por los tests y como referencia para los adaptadores HTTP/local.
 */
export abstract class InMemoryRepository<T> {
  protected readonly data = new Map<string, T>();

  async getAll(): Promise<T[]> {
    return Array.from(this.data.values());
  }

  async getById(id: Id): Promise<T | null> {
    return this.data.get(id) ?? null;
  }

  async save(item: T): Promise<void> {
    const id = (item as { readonly id: Id }).id;
    this.data.set(id, item);
  }

  async delete(id: Id): Promise<void> {
    this.data.delete(id);
  }

  async clear(): Promise<void> {
    this.data.clear();
  }

  snapshot(): readonly T[] {
    return Array.from(this.data.values());
  }

  restore(items: readonly T[]): void {
    this.data.clear();
    for (const item of items) {
      this.data.set((item as { readonly id: Id }).id, item);
    }
  }
}
