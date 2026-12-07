import { describe, it, expect } from 'vitest';
import { FifoAllocator, allocateFifo } from '../FifoAllocator';
import { ProductionBatch, Sale, newId } from '../../model';

const productId = newId('p-1');

const batch = (overrides: Partial<ProductionBatch> = {}): ProductionBatch => ({
  id: newId('b'),
  batchCode: 'LOTE-01',
  date: '2026-11-08',
  productId,
  productName: 'Galletas',
  numberOfBatches: 1,
  unitsPerBatch: 5,
  totalUnitsProduced: 5,
  totalSuppliesCost: 25,
  costPerUnit: 5,
  unitsSold: 0,
  status: 'completado',
  ...overrides,
});

describe('FifoAllocator (dominio)', () => {
  it('asigna unidades al lote más antiguo primero (FIFO, fecha ascendente)', () => {
    const viejo = batch({ id: newId('b-viejo'), date: '2026-11-01', unitsSold: 0 });
    const nuevo = batch({ id: newId('b-nuevo'), date: '2026-11-10', unitsSold: 0 });
    // mismo producto, diferentes fechas
    const batches: ProductionBatch[] = [nuevo, viejo]; // desordenado a propósito

    const sale: Sale = {
      id: newId('s-1'),
      saleNumber: 'VTA-001',
      date: '2026-11-20',
      customerName: 'Cliente',
      items: [{ productId, productName: 'Galletas', quantity: 4, unitCost: 5, unitPrice: 12, totalPrice: 48, unitProfit: 7 }],
      subtotal: 48,
      taxRatePercent: 0,
      taxAmount: 0,
      totalAmount: 48,
      totalCost: 20,
      netProfit: 28,
      paymentMethod: 'Efectivo',
      paymentStatus: 'Pagado',
      allocations: [],
    };

    const result = allocateFifo(sale, batches);

    expect(result.covered).toBe(true);
    // El lote más antiguo (viejo, 01-11) debe recibir las 4 unidades
    const viejoAllocs = result.allocations.find((a) => a.productId === productId)?.allocations ?? [];
    expect(viejoAllocs.length).toBe(1);
    expect(viejoAllocs[0]?.batchId).toBe(viejo.id);
    expect(viejoAllocs[0]?.units).toBe(4);
    expect(FifoAllocator.allocateFifo(sale, batches).covered).toBe(true);
  });

  it('reparte entre varios lotes del mismo producto cuando uno no alcanza', () => {
    const a = batch({ id: newId('b-a'), date: '2026-11-01', unitsSold: 3 }); // quedan 2
    const b = batch({ id: newId('b-b'), date: '2026-11-05', unitsSold: 0 }); // quedan 5
    const batches: ProductionBatch[] = [a, b];

    const sale: Sale = {
      id: newId('s-1'),
      saleNumber: 'VTA-001',
      date: '2026-11-20',
      customerName: 'Cliente',
      items: [{ productId, productName: 'Galletas', quantity: 6, unitCost: 5, unitPrice: 12, totalPrice: 72, unitProfit: 7 }],
      subtotal: 72,
      taxRatePercent: 0,
      taxAmount: 0,
      totalAmount: 72,
      totalCost: 30,
      netProfit: 42,
      paymentMethod: 'Efectivo',
      paymentStatus: 'Pagado',
      allocations: [],
    };

    const result = allocateFifo(sale, batches);
    expect(result.covered).toBe(true);
    const allocs = result.allocations.find((a) => a.productId === productId)?.allocations ?? [];
    expect(allocs.map((x) => x.units).sort((x, y) => x - y)).toEqual([2, 4]);
  });

  it('detecta stock insuficiente (covered = false) cuando ningún lote alcanza', () => {
    const a = batch({ id: newId('b-a'), date: '2026-11-01', unitsSold: 4 }); // quedan 1
    const batches: ProductionBatch[] = [a];

    const sale: Sale = {
      id: newId('s-1'),
      saleNumber: 'VTA-001',
      date: '2026-11-20',
      customerName: 'Cliente',
      items: [{ productId, productName: 'Galletas', quantity: 5, unitCost: 5, unitPrice: 12, totalPrice: 60, unitProfit: 7 }],
      subtotal: 60,
      taxRatePercent: 0,
      taxAmount: 0,
      totalAmount: 60,
      totalCost: 25,
      netProfit: 35,
      paymentMethod: 'Efectivo',
      paymentStatus: 'Pagado',
      allocations: [],
    };

    const result = allocateFifo(sale, batches);
    expect(result.covered).toBe(false);
    const allocs = result.allocations.find((a) => a.productId === productId)?.allocations ?? [];
    expect(allocs.reduce((sum, x) => sum + x.units, 0)).toBe(1);
  });

  it('no asigna lotes de otro producto', () => {
    const otroProducto = batch({ id: newId('b-otro'), productId: newId('p-otro'), unitsSold: 0 });
    const batches: ProductionBatch[] = [otroProducto];

    const sale: Sale = {
      id: newId('s-1'),
      saleNumber: 'VTA-001',
      date: '2026-11-20',
      customerName: 'Cliente',
      items: [{ productId, productName: 'Galletas', quantity: 2, unitCost: 5, unitPrice: 12, totalPrice: 24, unitProfit: 7 }],
      subtotal: 24,
      taxRatePercent: 0,
      taxAmount: 0,
      totalAmount: 24,
      totalCost: 10,
      netProfit: 14,
      paymentMethod: 'Efectivo',
      paymentStatus: 'Pagado',
      allocations: [],
    };

    const result = allocateFifo(sale, batches);
    expect(result.covered).toBe(false);
  });
});
