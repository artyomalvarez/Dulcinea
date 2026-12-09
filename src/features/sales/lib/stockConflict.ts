import type { Product, ProductionBatch } from '../../../entities';

export interface StockShortfall {
  productId: string;
  name: string;
  requested: number;
  available: number;
}

/** Calcula unidades disponibles vigentes por producto a partir de los lotes activos. */
export function getAvailableUnitsForProduct(
  batches: ProductionBatch[],
  productId: string
): number {
  return batches
    .filter((b) => b.productId === productId && b.totalUnitsProduced - b.unitsSold > 0)
    .reduce((sum, b) => sum + (b.totalUnitsProduced - b.unitsSold), 0);
}

/** Detecta productos del carrito cuya cantidad supera el stock disponible actualizado. */
export function computeStockShortfalls(
  cartQuantities: Record<string, number>,
  products: Product[],
  batches: ProductionBatch[]
): StockShortfall[] {
  const shortfalls: StockShortfall[] = [];
  for (const [productId, requested] of Object.entries(cartQuantities)) {
    if (requested <= 0) continue;
    const product = products.find((p) => p.id === productId);
    if (!product) continue;
    const available = getAvailableUnitsForProduct(batches, productId);
    if (requested > available) {
      shortfalls.push({ productId, name: product.name, requested, available });
    }
  }
  return shortfalls;
}

/** Ajusta cada producto del carrito al máximo disponible (eliminando los agotados). */
export function clampQuantitiesToAvailable(
  cartQuantities: Record<string, number>,
  batches: ProductionBatch[]
): Record<string, number> {
  const next: Record<string, number> = {};
  for (const [productId, requested] of Object.entries(cartQuantities)) {
    const available = getAvailableUnitsForProduct(batches, productId);
    const clamped = Math.min(requested, available);
    if (clamped > 0) next[productId] = clamped;
  }
  return next;
}

/** Construye un mensaje simple en español explicando el faltante de stock. */
export function formatStockShortfallMessage(shortfalls: StockShortfall[]): string {
  if (shortfalls.length === 0) return '';
  const [first] = shortfalls;
  if (shortfalls.length === 1 && first) {
    return first.available > 0
      ? `Solo quedan ${first.available} de ${first.name}. ¿Vendemos ${first.available}?`
      : `Ya no quedan unidades disponibles de ${first.name}.`;
  }
  return shortfalls
    .map((s) =>
      s.available > 0 ? `${s.name}: solo quedan ${s.available}` : `${s.name}: sin existencias`
    )
    .join(' · ');
}
