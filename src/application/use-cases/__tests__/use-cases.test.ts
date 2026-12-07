import { describe, it, expect, beforeEach } from 'vitest';
import { isOk, isErr } from '../../../domain/Result';
import { createInMemoryAdapters, createId } from '../../../adapters/driven/in-memory';
import { RegisterProductionBatch } from '../RegisterProductionBatch';
import { CancelBatch } from '../CancelBatch';
import { RegisterSale } from '../RegisterSale';
import type { RegisterSaleInput } from '../RegisterSale';
import { CancelSale } from '../CancelSale';
import { Product, Ingredient, ProductionBatch } from '../../../domain/model';

describe('casos de uso (adaptador in-memory)', () => {
  let adapters: ReturnType<typeof createInMemoryAdapters>;
  let registerBatch: RegisterProductionBatch;
  let cancelBatch: CancelBatch;
  let registerSale: RegisterSale;
  let cancelSale: CancelSale;

  const ingId = createId('ing-1');
  const prodId = createId('prod-1');

  const product: Product = {
    id: prodId,
    name: 'Galletas de Prueba',
    category: 'Galletas',
    ingredients: [
      {
        ingredientId: ingId,
        name: 'Harina',
        quantity: 250,
        recipeUnit: 'g',
        calculatedCost: 5,
      },
    ],
    otherDirectCosts: 0,
    batchYieldUnits: 10,
    yieldUnitName: 'unidades',
    suggestedMarginPercent: 50,
    sellingPrice: 12,
  };

  const ingredient: Ingredient = {
    id: ingId,
    name: 'Harina',
    category: 'Harinas y Polvos',
    purchasePackageQuantity: 1000,
    purchasePackageUnit: 'g',
    purchaseCost: 10,
    currentStock: 1000,
  };

  beforeEach(() => {
    adapters = createInMemoryAdapters();
    registerBatch = new RegisterProductionBatch(
      adapters.products,
      adapters.batches,
      adapters.ingredients,
      adapters.ledger,
      adapters.idGenerator,
      adapters.clock,
      adapters.numbers,
      adapters.unitOfWork
    );
    cancelBatch = new CancelBatch(
      adapters.batches,
      adapters.ingredients,
      adapters.ledger,
      adapters.idGenerator,
      adapters.clock,
      adapters.unitOfWork
    );
    registerSale = new RegisterSale(
      adapters.sales,
      adapters.batches,
      adapters.products,
      adapters.ledger,
      adapters.idGenerator,
      adapters.clock,
      adapters.numbers,
      adapters.unitOfWork
    );
    cancelSale = new CancelSale(
      adapters.sales,
      adapters.batches,
      adapters.ledger,
      adapters.idGenerator,
      adapters.clock,
      adapters.unitOfWork
    );

    adapters.products.save(product);
    adapters.ingredients.save(ingredient);
  });

  const baseBatchInput = {
    productId: prodId,
    numberOfBatches: 1,
    unitsPerBatch: 10,
    date: '2026-12-01',
    totalSuppliesCost: 25,
    costPerUnit: 2.5,
  };

  it('RegisterProductionBatch: descuenta stock y guarda snapshot', async () => {
    const result = await registerBatch.execute(baseBatchInput);
    expect(isOk(result)).toBe(true);
    if (!isOk(result)) throw new Error('esperaba ok');

    const ing = await adapters.ingredients.getById(ingId);
    // 1000 - 250 g = 750 g
    expect(ing?.currentStock).toBe(750);

    const batches = await adapters.batches.getAll();
    expect(batches.length).toBe(1);
    expect(batches[0]?.recipeSnapshot?.[0]?.quantity).toBe(250);
    expect(batches[0]?.batchCode).toMatch(/^LOTE-2026-\d{3}$/);
  });

  it('RegisterProductionBatch: rechaza si stock insuficiente y no muta nada', async () => {
    await adapters.ingredients.save({ ...ingredient, currentStock: 100 });
    // requiere 250 g pero solo hay 100 g
    const result = await registerBatch.execute(baseBatchInput);
    expect(isErr(result)).toBe(true);
    if (isErr(result)) expect(result.error.code).toBe('INSUFFICIENT_STOCK');

    const ing = await adapters.ingredients.getById(ingId);
    expect(ing?.currentStock).toBe(100); // sin mutar
    const batches = await adapters.batches.getAll();
    expect(batches.length).toBe(0);
  });

  it('RegisterProductionBatch cancel: restaura usando el snapshot, no la receta actual', async () => {
    const created = await registerBatch.execute(baseBatchInput);
    if (!isOk(created)) throw new Error('esperaba ok');

    // Cambiar la receta del producto DESPUÉS de producir
    await adapters.products.save({
      ...product,
      ingredients: [{ ...product.ingredients[0]!, quantity: 999 }],
    });

    const cancelled = await cancelBatch.execute({ batchId: created.value.batch.id });
    expect(isOk(cancelled)).toBe(true);

    const ing = await adapters.ingredients.getById(ingId);
    // Debe restaurar los 250 g del snapshot, no los 999 de la receta actual
    expect(ing?.currentStock).toBe(1000);

    const remaining = await adapters.batches.getAll();
    expect(remaining.length).toBe(0);
  });

  it('RegisterSale: asigna FIFO (lote más antiguo primero)', async () => {
    await registerBatch.execute(baseBatchInput);
    const batchOld = await adapters.batches.getById(
      (await adapters.batches.getAll())[0]!.id
    );
    // crear un lote más nuevo del mismo producto
    await adapters.batches.save({
      ...batchOld!,
      id: createId('batch-new'),
      batchCode: 'LOTE-2026-002',
      date: '2026-12-05',
      unitsSold: 0,
    });

    const saleResult = await registerSale.execute({
      customerName: 'Cliente',
      items: [{ productId: prodId, quantity: 12, unitCost: 2.5, unitPrice: 12 }],
      subtotal: 144,
      taxRatePercent: 0,
      taxAmount: 0,
      totalAmount: 144,
      totalCost: 30,
      netProfit: 114,
      paymentMethod: 'Efectivo',
      paymentStatus: 'Pagado',
    });
    expect(isOk(saleResult)).toBe(true);
    if (!isOk(saleResult)) throw new Error('esperaba ok');

    const sale = saleResult.value.sale;
    // 10 del lote viejo + 2 del nuevo
    const allocs = sale.allocations.sort((a, b) => a.units - b.units);
    expect(allocs.map((a) => a.units)).toEqual([2, 10]);

    const batches = await adapters.batches.getAll();
    const oldBatch = batches.find((b) => b.id === batchOld!.id)!;
    expect(oldBatch.unitsSold).toBe(10);
    expect(oldBatch.status).toBe('agotado');
    const newBatch = batches.find((b) => b.id === createId('batch-new'))!;
    expect(newBatch.unitsSold).toBe(2);
  });

  it('RegisterSale: rechaza TODA la venta si stock insuficiente (sin venta parcial)', async () => {
    await registerBatch.execute(baseBatchInput);
    // solo 10 unidades disponibles, se piden 12
    const result = await registerSale.execute({
      customerName: 'Cliente',
      items: [{ productId: prodId, quantity: 12, unitCost: 2.5, unitPrice: 12 }],
      subtotal: 144,
      taxRatePercent: 0,
      taxAmount: 0,
      totalAmount: 144,
      totalCost: 30,
      netProfit: 114,
      paymentMethod: 'Efectivo',
      paymentStatus: 'Pagado',
    });
    expect(isErr(result)).toBe(true);
    if (isErr(result)) expect(result.error.code).toBe('INSUFFICIENT_STOCK');

    const batches = await adapters.batches.getAll();
    expect(batches[0]?.unitsSold).toBe(0); // sin descuento
    const sales = await adapters.sales.getAll();
    expect(sales.length).toBe(0); // no se guardó venta parcial
  });

  it('CancelSale: revierte exactamente las asignaciones guardadas', async () => {
    await registerBatch.execute(baseBatchInput);
    const created = await registerSale.execute({
      customerName: 'Cliente',
      items: [{ productId: prodId, quantity: 5, unitCost: 2.5, unitPrice: 12 }],
      subtotal: 60,
      taxRatePercent: 0,
      taxAmount: 0,
      totalAmount: 60,
      totalCost: 12.5,
      netProfit: 47.5,
      paymentMethod: 'Efectivo',
      paymentStatus: 'Pagado',
    });
    if (!isOk(created)) throw new Error('esperaba ok');

    const batchId = created.value.sale.allocations[0]!.batchId;
    const cancelled = await cancelSale.execute({ saleId: created.value.sale.id });
    expect(isOk(cancelled)).toBe(true);

    const after = await adapters.batches.getById(batchId);
    // Debe volver exactamente a lo que estaba antes de la venta (0)
    expect(after?.unitsSold).toBe(0);
    const sales = await adapters.sales.getAll();
    expect(sales.length).toBe(0);
  });

  it('RegisterSale: idempotencia (misma clave no duplica)', async () => {
    await registerBatch.execute(baseBatchInput);
    const input: RegisterSaleInput = {
      customerName: 'Cliente',
      items: [{ productId: prodId, quantity: 3, unitCost: 2.5, unitPrice: 12 }],
      subtotal: 36,
      taxRatePercent: 0,
      taxAmount: 0,
      totalAmount: 36,
      totalCost: 7.5,
      netProfit: 28.5,
      paymentMethod: 'Efectivo',
      paymentStatus: 'Pagado',
      idempotencyKey: 'venta-1',
    };
    const r1 = await registerSale.execute(input);
    const r2 = await registerSale.execute(input);
    expect(isOk(r1) && isOk(r2)).toBe(true);
    if (isOk(r1) && isOk(r2)) {
      expect(r1.value.sale.id).toBe(r2.value.sale.id); // misma venta
    }
    const sales = await adapters.sales.getAll();
    expect(sales.length).toBe(1); // no duplicada
  });
});
