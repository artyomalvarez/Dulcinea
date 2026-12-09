import type { Sale } from '../../../../entities';

export interface QueuedOfflineSale {
  businessId: string;
  sale: Sale;
  queuedAt: string;
}

const STORAGE_KEY = 'dulcinea_offline_sales_queue_v1';

function safeReadStorage(storage: Pick<Storage, 'getItem'> | null): QueuedOfflineSale[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is QueuedOfflineSale =>
        Boolean(item) &&
        typeof item.businessId === 'string' &&
        Boolean(item.sale) &&
        typeof item.sale.id === 'string'
    );
  } catch {
    return [];
  }
}

function safeWriteStorage(
  storage: Pick<Storage, 'setItem'> | null,
  items: QueuedOfflineSale[]
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Cuota llena o almacenamiento restringido
  }
}

function defaultStorage(): Storage | null {
  return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
}

/** Devuelve las ventas pendientes en cola para un negocio específico (aislamiento multi-tenant). */
export function getQueuedOfflineSales(
  businessId: string,
  storage: Pick<Storage, 'getItem'> | null = defaultStorage()
): QueuedOfflineSale[] {
  if (!businessId) return [];
  return safeReadStorage(storage).filter((q) => q.businessId === businessId);
}

/** Agrega una venta a la cola local si no está repetida (usa `sale.id` como clave única). */
export function enqueueOfflineSale(
  businessId: string,
  sale: Sale,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = defaultStorage()
): QueuedOfflineSale[] {
  const all = safeReadStorage(storage);
  if (!all.some((q) => q.businessId === businessId && q.sale.id === sale.id)) {
    all.push({
      businessId,
      sale: { ...sale },
      queuedAt: new Date().toISOString(),
    });
    safeWriteStorage(storage, all);
  }
  return all.filter((q) => q.businessId === businessId);
}

/** Elimina una venta ya sincronizada o descartada de la cola local. */
export function removeQueuedOfflineSale(
  businessId: string,
  saleId: string,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = defaultStorage()
): QueuedOfflineSale[] {
  const next = safeReadStorage(storage).filter(
    (q) => !(q.businessId === businessId && q.sale.id === saleId)
  );
  safeWriteStorage(storage, next);
  return next.filter((q) => q.businessId === businessId);
}
