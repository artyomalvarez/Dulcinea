import { describe, it, expect } from 'vitest';
import type { Sale } from '../../../../../entities';
import {
  enqueueOfflineSale,
  getQueuedOfflineSales,
  removeQueuedOfflineSale,
} from '../offlineSalesQueue';

function makeMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

const sampleSale = (id: string) =>
  ({
    id,
    saleNumber: 'VTA-001',
    date: '2026-12-08',
    customerName: 'Cliente Mostrador',
    items: [],
    subtotal: 10000,
    taxRatePercent: 0,
    taxAmount: 0,
    totalAmount: 10000,
    totalCost: 5000,
    netProfit: 5000,
    paymentMethod: 'Efectivo',
    paymentStatus: 'Pagado',
  }) as unknown as Sale;

describe('cola local offline de ventas', () => {
  it('encola sin duplicar por id y aísla por negocio', () => {
    const storage = makeMemoryStorage();

    enqueueOfflineSale('biz-a', sampleSale('sale-1'), storage);
    enqueueOfflineSale('biz-a', sampleSale('sale-1'), storage);
    enqueueOfflineSale('biz-b', sampleSale('sale-2'), storage);

    expect(getQueuedOfflineSales('biz-a', storage).map((q) => q.sale.id)).toEqual(['sale-1']);
    expect(getQueuedOfflineSales('biz-b', storage).map((q) => q.sale.id)).toEqual(['sale-2']);
  });

  it('elimina solo la venta del negocio correspondiente', () => {
    const storage = makeMemoryStorage();
    enqueueOfflineSale('biz-a', sampleSale('sale-1'), storage);
    enqueueOfflineSale('biz-b', sampleSale('sale-1'), storage);

    removeQueuedOfflineSale('biz-a', 'sale-1', storage);
    expect(getQueuedOfflineSales('biz-a', storage)).toHaveLength(0);
    expect(getQueuedOfflineSales('biz-b', storage)).toHaveLength(1);
  });

  it('tolera JSON corrupto en localStorage sin lanzar error', () => {
    const storage = makeMemoryStorage();
    storage.setItem('dulcinea_offline_sales_queue_v1', '{no-json');
    expect(getQueuedOfflineSales('biz-a', storage)).toEqual([]);
  });
});
