import {
  Sale,
  SaleLine,
  ProductionBatch,
} from '../model';

export interface SaleItemTotals {
  readonly totalCost: number;
  readonly totalPrice: number;
  readonly unitProfit: number;
  readonly totalProfit: number;
}

export interface SaleTotals {
  readonly subtotal: number;
  readonly taxAmount: number;
  readonly totalAmount: number;
  readonly totalCost: number;
  readonly netProfit: number;
}

/**
 * Calcula los totales derivados de un único SaleItem / SaleLine.
 */
export const calculateSaleItemTotals = (
  item: Pick<SaleItem, 'quantity' | 'unitCost' | 'unitPrice'>
): SaleItemTotals => {
  const qty = Number(item.quantity) || 0;
  const unitCost = Number(item.unitCost) || 0;
  const unitPrice = Number(item.unitPrice) || 0;

  const totalCost = Math.round(qty * unitCost * 100) / 100;
  const totalPrice = Math.round(qty * unitPrice * 100) / 100;
  const unitProfit = Math.round((unitPrice - unitCost) * 100) / 100;
  const totalProfit = Math.round((totalPrice - totalCost) * 100) / 100;

  return {
    totalCost,
    totalPrice,
    unitProfit,
    totalProfit,
  };
};

/**
 * Calcula subtotal, taxAmount, totalAmount, totalCost y netProfit de una Sale.
 */
export const calculateSaleTotals = (
  items: Pick<SaleLine, 'quantity' | 'unitCost' | 'unitPrice'>[],
  taxRatePercent: number = 0
): SaleTotals => {
  let subtotal = 0;
  let totalCost = 0;

  for (const item of items) {
    const lineTotals = calculateSaleItemTotals(item);
    subtotal += lineTotals.totalPrice;
    totalCost += lineTotals.totalCost;
  }

  subtotal = Math.round(subtotal * 100) / 100;
  totalCost = Math.round(totalCost * 100) / 100;
  const netProfit = Math.round((subtotal - totalCost) * 100) / 100;
  const safeTaxRate = Number(taxRatePercent) > 0 ? Number(taxRatePercent) : 0;
  const taxAmount = Math.round(subtotal * (safeTaxRate / 100) * 100) / 100;
  const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;

  return {
    subtotal,
    taxAmount,
    totalAmount,
    totalCost,
    netProfit,
  };
};

export type SaleItem = SaleLine;

/**
 * Reparte la venta entre los lotes disponibles (sin mutar el estado original).
 * Asigna por orden de llegada del arreglo de lotes recibido.
 */
export const applySaleToBatches = (sale: Sale, batches: ProductionBatch[]): ProductionBatch[] => {
  const remainingItems = sale.items.map((item) => ({ ...item }));

  return batches.map((batch) => {
    const saleItem = remainingItems.find((item) => item.productId === batch.productId);
    if (!saleItem || saleItem.quantity <= 0) return batch;

    const availableInBatch = batch.totalUnitsProduced - batch.unitsSold;
    if (availableInBatch <= 0) return batch;

    const unitsToDeduct = Math.min(availableInBatch, saleItem.quantity);
    saleItem.quantity -= unitsToDeduct;

    const newUnitsSold = batch.unitsSold + unitsToDeduct;

    return {
      ...batch,
      unitsSold: newUnitsSold,
      status: newUnitsSold >= batch.totalUnitsProduced ? 'agotado' : 'completado',
    } as ProductionBatch;
  });
};

/**
 * Devuelve el stock a los lotes cuando se elimina una venta.
 */
export const revertSaleFromBatches = (sale: Sale, batches: ProductionBatch[]): ProductionBatch[] => {
  const remainingItems = sale.items.map((item) => ({ ...item }));

  return batches.map((batch) => {
    const saleItem = remainingItems.find((item) => item.productId === batch.productId);
    if (!saleItem || saleItem.quantity <= 0 || batch.unitsSold <= 0) return batch;

    const unitsToRestore = Math.min(batch.unitsSold, saleItem.quantity);
    saleItem.quantity -= unitsToRestore;

    const newUnitsSold = Math.max(0, batch.unitsSold - unitsToRestore);

    return {
      ...batch,
      unitsSold: newUnitsSold,
      status: newUnitsSold < batch.totalUnitsProduced ? 'completado' : 'agotado',
    } as ProductionBatch;
  });
};

export const SalesService = {
  calculateSaleItemTotals,
  calculateSaleTotals,
  applySaleToBatches,
  revertSaleFromBatches,
};
