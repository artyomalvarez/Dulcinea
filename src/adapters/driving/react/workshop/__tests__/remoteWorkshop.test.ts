import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createHttpAdapters } from '../../../../driven/http';
import { HttpClient } from '../../../../driven/http/HttpClient';
import { DomainError } from '../../../../../domain/errors';
import type { Sale } from '../../../../../entities';
import { createRemoteWorkshop } from '../remoteWorkshop';
import { BLANK_BUSINESS, resetRemoteStore, useRemoteStore } from '../remoteStore';

interface Call {
  method: string;
  path: string;
  body?: Record<string, unknown>;
  headers: Record<string, string>;
}

/** Servidor falso en memoria: responde como la API real (incluido el 409 de stock). */
function startFakeServer(opts: { failReads?: boolean } = {}) {
  const calls: Call[] = [];
  const db = {
    ingredients: [
      {
        id: 'ing-1', name: 'Harina', category: 'Harinas y Polvos', purchasePackageQuantity: 1000,
        purchasePackageUnit: 'g', purchaseCost: 3500, currentStock: 5000,
      },
    ],
    products: [
      {
        id: 'prod-1', name: 'Brownie', category: 'Pasteles', ingredients: [], otherDirectCosts: 0,
        batchYieldUnits: 10, yieldUnitName: 'unidades', suggestedMarginPercent: 50, sellingPrice: 5000,
      },
    ],
    batches: [
      {
        id: 'batch-1', batchCode: 'LOTE-1', date: '2026-12-01', productId: 'prod-1', productName: 'Brownie',
        numberOfBatches: 1, unitsPerBatch: 10, totalUnitsProduced: 10, totalSuppliesCost: 20000,
        costPerUnit: 2000, unitsSold: 0, status: 'Completado',
      },
    ],
    sales: [] as Record<string, unknown>[],
    invoices: [
      {
        id: 'inv-1', invoiceNumber: 'FACT-1', issueDate: '2026-12-01', dueDate: '2026-12-15', businessName: 'X',
        businessTaxId: '', businessAddress: '', businessPhone: '', businessEmail: '', customerName: 'Ana',
        items: [], subtotal: 0, taxRatePercent: 0, taxAmount: 0, total: 0, paymentMethod: 'Efectivo',
        status: 'Emitida',
      },
    ],
    wastes: [] as Record<string, unknown>[],
  };

  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init?: RequestInit) => {
      const url = new URL(input, 'http://api.test');
      const method = init?.method ?? 'GET';
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined;
      const headers = (init?.headers ?? {}) as Record<string, string>;
      calls.push({ method, path: url.pathname, body, headers });
      const p = url.pathname;

      if (opts.failReads && method === 'GET') return json(500, { code: 'INTERNAL_ERROR', title: 'x' });

      if (method === 'GET') {
        if (p === '/api/v1/business') return json(404, {});
        if (p === '/api/v1/ingredients') return json(200, db.ingredients);
        if (p === '/api/v1/products') return json(200, db.products);
        if (p === '/api/v1/production-batches') return json(200, db.batches);
        if (p === '/api/v1/sales') return json(200, db.sales);
        if (p === '/api/v1/invoices') return json(200, db.invoices);
        if (p === '/api/v1/wastes') return json(200, db.wastes);
        const inv = db.invoices.find((i) => p === `/api/v1/invoices/${i.id}`);
        if (inv) return json(200, inv);
        return json(404, {});
      }

      if (method === 'POST' && p === '/api/v1/sales') {
        const items = body!.items as Array<{ productId: string; quantity: number }>;
        const line = items[0]!;
        const batch = db.batches[0]!;
        const available = batch.totalUnitsProduced - batch.unitsSold;
        if (line.quantity > available) {
          return json(409, { type: 'INSUFFICIENT_STOCK', code: 'INSUFFICIENT_STOCK', detail: 'Stock insuficiente' });
        }
        batch.unitsSold += line.quantity;
        db.sales.push({
          id: 'sale-server-1', saleNumber: 'VTA-001', date: '2026-12-07', customerName: body!.customerName,
          items: [{ productId: 'prod-1', productName: 'Brownie', quantity: line.quantity, unitCost: 2000,
            unitPrice: 5000, totalPrice: 5000 * line.quantity, unitProfit: 3000 }],
          subtotal: 0, taxRatePercent: 0, taxAmount: 0, totalAmount: 0, totalCost: 0, netProfit: 0,
          paymentMethod: 'Efectivo', paymentStatus: 'Pagado', allocations: [],
        });
        return json(201, db.sales[0]);
      }
      if (method === 'POST' && p === '/api/v1/ingredients') return json(201, db.ingredients[0]);
      if (method === 'POST' && p === '/api/v1/production-batches') return json(201, db.batches[0]);
      if (method === 'POST' && p.endsWith('/adjust-stock')) return json(200, db.ingredients[0]);
      if (method === 'POST' && p.endsWith('/void')) return json(200, { ...db.invoices[0], status: 'Anulada' });
      if (method === 'DELETE') return new Response(null, { status: 204 });
      return json(404, {});
    })
  );
  return { calls, db };
}

const sale = (quantity: number): Sale => ({
  id: 'sale-client-1',
  saleNumber: 'VTA-001',
  date: '2026-12-07',
  customerName: 'Ana',
  items: [
    { productId: 'prod-1', productName: 'Brownie', quantity, unitCost: 2000, unitPrice: 5000,
      totalPrice: 5000 * quantity, unitProfit: 3000 },
  ],
  subtotal: 0, taxRatePercent: 0, taxAmount: 0, totalAmount: 0, totalCost: 0, netProfit: 0,
  paymentMethod: 'Efectivo',
  paymentStatus: 'Pagado',
});

function setup(opts: { failReads?: boolean } = {}) {
  const server = startFakeServer(opts);
  const http = new HttpClient('');
  const workshop = createRemoteWorkshop({ adapters: createHttpAdapters(http), http, store: useRemoteStore });
  return { ...server, workshop };
}

describe('modo servidor (RemoteWorkshop)', () => {
  beforeEach(() => resetRemoteStore());
  afterEach(() => vi.unstubAllGlobals());

  it('load() trae todo y usa un perfil en blanco si el servidor aún no tiene uno', async () => {
    const { workshop } = setup();
    await workshop.load();
    const s = useRemoteStore.getState();
    expect(s.status).toBe('ready');
    expect(s.products).toHaveLength(1);
    expect(s.batches).toHaveLength(1);
    expect(s.business).toEqual(BLANK_BUSINESS);
  });

  it('load() deja status "error" con un mensaje en palabras simples si el servidor falla', async () => {
    const { workshop } = setup({ failReads: true });
    await workshop.load();
    const s = useRemoteStore.getState();
    expect(s.status).toBe('error');
    expect(s.error).toMatch(/de nuestro lado/);
  });

  it('REGRESIÓN: registrar una venta envía UNA sola orden al servidor y no crea lotes', async () => {
    const { workshop, calls } = setup();
    await workshop.load();
    calls.length = 0;

    await workshop.actions.saveSale(sale(3));

    const posts = calls.filter((c) => c.method === 'POST');
    expect(posts.map((c) => c.path)).toEqual(['/api/v1/sales']);
    expect(posts[0]!.headers['Idempotency-Key']).toBe('sale-client-1');
    const items = posts[0]!.body!.items as Array<{ overrideUnitPrice: number }>;
    expect(items[0]!.overrideUnitPrice).toBe(5000);

    // El estado en pantalla sale del servidor (que descontó el lote por FIFO).
    const s = useRemoteStore.getState();
    expect(s.sales).toHaveLength(1);
    expect(s.sales[0]!.saleNumber).toBe('VTA-001');
    expect(s.batches[0]!.unitsSold).toBe(3);
  });

  it('si no alcanza el stock, lanza INSUFFICIENT_STOCK y deja la pantalla con los datos reales', async () => {
    const { workshop } = setup();
    await workshop.load();

    await expect(workshop.actions.saveSale(sale(99))).rejects.toMatchObject({
      code: 'INSUFFICIENT_STOCK',
    });
    await expect(workshop.actions.saveSale(sale(99))).rejects.toBeInstanceOf(DomainError);

    const s = useRemoteStore.getState();
    expect(s.sales).toHaveLength(0);
    expect(s.batches[0]!.unitsSold).toBe(0);
  });

  it('registrar un lote usa Idempotency-Key y relee lotes e ingredientes', async () => {
    const { workshop, calls } = setup();
    await workshop.load();
    calls.length = 0;

    await workshop.actions.saveBatch({
      id: 'batch-client-1', batchCode: 'x', date: '2026-12-07', productId: 'prod-1', productName: 'Brownie',
      numberOfBatches: 2, unitsPerBatch: 10, totalUnitsProduced: 20, totalSuppliesCost: 0, costPerUnit: 0,
      unitsSold: 0, status: 'completado',
    });

    const post = calls.find((c) => c.method === 'POST')!;
    expect(post.path).toBe('/api/v1/production-batches');
    expect(post.headers['Idempotency-Key']).toBe('batch-client-1');
    expect(post.body).toMatchObject({ productId: 'prod-1', numberOfBatches: 2 });
    const reads = calls.filter((c) => c.method === 'GET').map((c) => c.path);
    expect(reads).toEqual(expect.arrayContaining(['/api/v1/production-batches', '/api/v1/ingredients']));
  });

  it('ajustar el stock manda la DIFERENCIA, y no llama al servidor si no cambió', async () => {
    const { workshop, calls } = setup();
    await workshop.load();
    calls.length = 0;

    await workshop.actions.updateIngredientStock('ing-1', 4200); // había 5000
    const adjust = calls.find((c) => c.path === '/api/v1/ingredients/ing-1/adjust-stock')!;
    expect(adjust.body!.deltaQuantity).toBe(-800);

    calls.length = 0;
    await workshop.actions.updateIngredientStock('ing-1', 5000);
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
  });

  it('al guardar un ingrediente normaliza las categorías antiguas', async () => {
    const { workshop, calls } = setup();
    await workshop.load();
    calls.length = 0;

    await workshop.actions.saveIngredient({
      id: 'ing-new', name: 'Avena', category: 'Harinas y Granos', purchasePackageQuantity: 500,
      purchasePackageUnit: 'g', purchaseCost: 2000, currentStock: 500,
    });
    const post = calls.find((c) => c.method === 'POST' && c.path === '/api/v1/ingredients')!;
    expect(post.body!.category).toBe('Harinas y Polvos');
  });

  it('"eliminar" una factura la anula en el servidor (las facturas no se borran)', async () => {
    const { workshop, calls } = setup();
    await workshop.load();
    calls.length = 0;

    await workshop.actions.deleteInvoice('inv-1');
    expect(calls.some((c) => c.method === 'POST' && c.path === '/api/v1/invoices/inv-1/void')).toBe(true);
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
  });

  it('una factura solo puede pasar a "Pagada" o "Anulada", nunca volver a "Emitida"', async () => {
    const { workshop, calls } = setup();
    await workshop.load();
    useRemoteStore.setState({
      invoices: useRemoteStore.getState().invoices.map((i) => ({ ...i, status: 'Pagada' as const })),
    });
    calls.length = 0;

    await expect(workshop.actions.updateInvoiceStatus('inv-1', 'Emitida')).rejects.toMatchObject({
      code: 'UNSUPPORTED',
    });
    expect(calls.some((c) => c.method === 'POST')).toBe(false); // ni siquiera llega al servidor
  });

  it('restablecer y vaciar no existen en modo servidor', async () => {
    const { workshop } = setup();
    await expect(workshop.actions.resetToDefaults()).rejects.toMatchObject({ code: 'UNSUPPORTED' });
    await expect(workshop.actions.clearAllData()).rejects.toMatchObject({ code: 'UNSUPPORTED' });
  });
});
