import { Id } from '../model/Id';
import { Sale } from '../model/Sale';
import { ProductionBatch } from '../model/ProductionBatch';

export interface BatchAllocation {
  readonly batchId: Id;
  readonly units: number;
}

export interface ItemAllocation {
  readonly productId: Id;
  readonly allocations: BatchAllocation[];
}

/**
 * Asigna las unidades de una venta a lotes por orden de antigüedad (FIFO):
 * se consume primero el lote más antiguo con disponibilidad.
 *
 * Devuelve la asignación venta → lote (para reversión exacta) y si se cubrió
 * toda la cantidad solicitada.
 */
export function allocateFifo(
  sale: Sale,
  batches: ProductionBatch[]
): { readonly allocations: ItemAllocation[]; readonly covered: boolean } {
  // Disponible restante por lote (total producido - ya vendido).
  const remainingByBatch = new Map<string, number>();
  for (const batch of batches) {
    remainingByBatch.set(batch.id, batch.totalUnitsProduced - batch.unitsSold);
  }

  // FIFO: lotes más antiguos primero (fecha ascendente).
  const sorted = [...batches].sort((a, b) => a.date.localeCompare(b.date));

  const itemAllocations: ItemAllocation[] = [];
  let covered = true;

  for (const item of sale.items) {
    let remaining = item.quantity;
    const allocs: BatchAllocation[] = [];

    for (const batch of sorted) {
      if (batch.productId !== item.productId) continue;
      const avail = remainingByBatch.get(batch.id) ?? 0;
      if (avail <= 0) continue;

      const take = Math.min(avail, remaining);
      if (take > 0) {
        remainingByBatch.set(batch.id, avail - take);
        remaining -= take;
        allocs.push({ batchId: batch.id, units: take });
      }
      if (remaining <= 0) break;
    }

    if (remaining > 0) covered = false;
    itemAllocations.push({ productId: item.productId, allocations: allocs });
  }

  return { allocations: itemAllocations, covered };
}

export const FifoAllocator = {
  allocateFifo,
};
