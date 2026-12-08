import { describe, it, expect } from 'vitest';
import type { Product, ProductionBatch } from '../../../entities';
import {
  clampQuantitiesToAvailable,
  computeStockShortfalls,
  formatStockShortfallMessage,
} from '../lib/stockConflict';

const products = [
  { id: 'p1', name: 'Brownies' },
  { id: 'p2', name: 'Galletas' },
] as unknown as Product[];

const batches = [
  { id: 'b1', productId: 'p1', totalUnitsProduced: 10, unitsSold: 7 }, // quedan 3
  { id: 'b2', productId: 'p2', totalUnitsProduced: 5, unitsSold: 5 },  // quedan 0
] as unknown as ProductionBatch[];

describe('manejo de conflicto de stock en ventas (409)', () => {
  it('detecta qué producto excede lo disponible y genera el mensaje simple', () => {
    const shortfalls = computeStockShortfalls({ p1: 5 }, products, batches);
    expect(shortfalls).toEqual([
      { productId: 'p1', name: 'Brownies', requested: 5, available: 3 },
    ]);
    expect(formatStockShortfallMessage(shortfalls)).toBe(
      'Solo quedan 3 de Brownies. ¿Vendemos 3?'
    );
  });

  it('ajusta el carrito al máximo disponible y quita agotados', () => {
    const adjusted = clampQuantitiesToAvailable({ p1: 5, p2: 2 }, batches);
    expect(adjusted).toEqual({ p1: 3 });
  });

  it('avisa claramente cuando ya no quedan unidades', () => {
    const shortfalls = computeStockShortfalls({ p2: 2 }, products, batches);
    expect(formatStockShortfallMessage(shortfalls)).toBe(
      'Ya no quedan unidades disponibles de Galletas.'
    );
  });
});
