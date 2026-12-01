import { describe, it, expect, beforeEach } from 'vitest';
import { useAppStore } from '../useAppStore';
import {
  INITIAL_BUSINESS_PROFILE,
  INITIAL_INGREDIENTS,
  INITIAL_PRODUCTS,
  INITIAL_BATCHES,
  INITIAL_SALES,
  INITIAL_INVOICES,
  INITIAL_WASTES,
} from '../../api/initialData';
import { Ingredient, Product, ProductionBatch, Sale } from '../../../entities';

function resetState() {
  localStorage.clear();
  useAppStore.setState({
    business: { ...INITIAL_BUSINESS_PROFILE },
    ingredients: INITIAL_INGREDIENTS.map((i) => ({ ...i })),
    products: INITIAL_PRODUCTS.map((p) => ({
      ...p,
      ingredients: p.ingredients.map((r) => ({ ...r })),
    })),
    batches: INITIAL_BATCHES.map((b) => ({ ...b })),
    sales: INITIAL_SALES.map((s) => ({ ...s })),
    invoices: INITIAL_INVOICES.map((inv) => ({ ...inv })),
    wastes: INITIAL_WASTES.map((w) => ({ ...w })),
  });
}

describe('useAppStore - caracterización (comportamiento actual antes de hexagonal)', () => {
  beforeEach(resetState);

  it('saveBatch: lote nuevo descuenta insumos y agrega el lote', () => {
    const product: Product = {
      id: 'prod-muffins',
      name: 'Muffins',
      category: 'Cupcakes',
      ingredients: [
        {
          ingredientId: 'ing-harina',
          name: 'Harina de Trigo',
          quantity: 250,
          recipeUnit: 'g',
          calculatedCost: 1,
        },
        {
          ingredientId: 'ing-huevo',
          name: 'Huevos',
          quantity: 2,
          recipeUnit: 'pza',
          calculatedCost: 1,
        },
      ],
      otherDirectCosts: 1,
      batchYieldUnits: 12,
      yieldUnitName: 'muffins',
      suggestedMarginPercent: 50,
      sellingPrice: 3,
    };
    useAppStore.getState().saveProduct(product);

    useAppStore.getState().saveIngredient({
      id: 'ing-harina',
      name: 'Harina de Trigo',
      category: 'Harinas y Polvos',
      purchasePackageQuantity: 1,
      purchasePackageUnit: 'kg',
      purchaseCost: 4,
      currentStock: 5,
    });
    useAppStore.getState().saveIngredient({
      id: 'ing-huevo',
      name: 'Huevos',
      category: 'Huevos',
      purchasePackageQuantity: 12,
      purchasePackageUnit: 'pza',
      purchaseCost: 6,
      currentStock: 24,
    });

    const batch: ProductionBatch = {
      id: 'batch-new',
      batchCode: 'LOTE-NEW',
      date: '2026-12-01',
      productId: 'prod-muffins',
      productName: 'Muffins',
      numberOfBatches: 2.5,
      unitsPerBatch: 12,
      totalUnitsProduced: 30,
      totalSuppliesCost: 7.5,
      costPerUnit: 0.25,
      unitsSold: 0,
      status: 'completado',
    };

    useAppStore.getState().saveBatch(batch);

    const state = useAppStore.getState();
    expect(state.batches.find((b) => b.id === 'batch-new')).toEqual(batch);
    // 250g * 2.5 = 625g = 0.625kg -> 5 - 0.625 = 4.375
    expect(state.ingredients.find((i) => i.id === 'ing-harina')?.currentStock).toBe(4.375);
    // 2 pzas * 2.5 = 5 pzas -> 24 - 5 = 19
    expect(state.ingredients.find((i) => i.id === 'ing-huevo')?.currentStock).toBe(19);
  });

  it('saveBatch: lote existente reemplaza sin descontar dos veces', () => {
    const product: Product = {
      id: 'prod-muffins',
      name: 'Muffins',
      category: 'Cupcakes',
      ingredients: [
        {
          ingredientId: 'ing-harina',
          name: 'Harina de Trigo',
          quantity: 250,
          recipeUnit: 'g',
          calculatedCost: 1,
        },
      ],
      otherDirectCosts: 1,
      batchYieldUnits: 12,
      yieldUnitName: 'muffins',
      suggestedMarginPercent: 50,
      sellingPrice: 3,
    };
    useAppStore.getState().saveProduct(product);
    useAppStore.getState().saveIngredient({
      id: 'ing-harina',
      name: 'Harina de Trigo',
      category: 'Harinas y Polvos',
      purchasePackageQuantity: 1,
      purchasePackageUnit: 'kg',
      purchaseCost: 4,
      currentStock: 5,
    });

    const batch: ProductionBatch = {
      id: 'batch-exist',
      batchCode: 'LOTE-EXIST',
      date: '2026-12-01',
      productId: 'prod-muffins',
      productName: 'Muffins',
      numberOfBatches: 1,
      unitsPerBatch: 12,
      totalUnitsProduced: 12,
      totalSuppliesCost: 2.5,
      costPerUnit: 0.25,
      unitsSold: 0,
      status: 'completado',
    };

    useAppStore.getState().saveBatch(batch); // primera vez: descuenta 0.25kg -> 4.75
    const stockAfterFirst = useAppStore
      .getState()
      .ingredients.find((i) => i.id === 'ing-harina')?.currentStock;
    expect(stockAfterFirst).toBe(4.75);

    useAppStore.getState().saveBatch({ ...batch, totalSuppliesCost: 999 }); // reemplaza: NO descuenta de nuevo
    expect(useAppStore.getState().ingredients.find((i) => i.id === 'ing-harina')?.currentStock).toBe(
      stockAfterFirst
    );
    expect(useAppStore.getState().batches.find((b) => b.id === 'batch-exist')?.totalSuppliesCost).toBe(
      999
    );
  });

  it('deleteBatch: restaura insumos con la receta del lote y elimina el lote', () => {
    useAppStore.getState().saveProduct(INITIAL_PRODUCTS[0]!);
    useAppStore.getState().saveBatch(INITIAL_BATCHES[5]!); // batch-001, 15 galletas, harina 350g

    const harina = INITIAL_INGREDIENTS.find((i) => i.id === 'ing-1')!;
    useAppStore.getState().saveIngredient({ ...harina, currentStock: 10 });

    useAppStore.getState().deleteBatch('batch-001');

    const state = useAppStore.getState();
    expect(state.batches.find((b) => b.id === 'batch-001')).toBeUndefined();
    // Se restaura usando la receta del producto (comportamiento actual)
    expect(state.ingredients.find((i) => i.id === 'ing-1')?.currentStock).toBeGreaterThan(10);
  });

  it('saveSale: reparte la venta entre varios lotes y agrega la venta', () => {
    const batches: ProductionBatch[] = [
      {
        id: 'batch-a',
        batchCode: 'LOTE-A',
        date: '2026-11-08',
        productId: 'prod-cookies-15',
        productName: 'Galletas',
        numberOfBatches: 3,
        unitsPerBatch: 5,
        totalUnitsProduced: 15,
        totalSuppliesCost: 75,
        costPerUnit: 5,
        unitsSold: 12, // quedan 3
        status: 'completado',
      },
      {
        id: 'batch-b',
        batchCode: 'LOTE-B',
        date: '2026-11-09',
        productId: 'prod-cookies-15',
        productName: 'Galletas',
        numberOfBatches: 3,
        unitsPerBatch: 5,
        totalUnitsProduced: 15,
        totalSuppliesCost: 75,
        costPerUnit: 5,
        unitsSold: 0, // quedan 15
        status: 'completado',
      },
    ];
    useAppStore.getState().saveProduct(INITIAL_PRODUCTS[0]!);
    useAppStore.setState({ batches });

    const sale: Sale = {
      id: 'sale-test',
      saleNumber: 'VTA-TEST',
      date: '2026-11-09',
      customerName: 'Cliente Prueba',
      items: [
        {
          productId: 'prod-cookies-15',
          productName: 'Galletas',
          quantity: 10,
          unitCost: 5,
          unitPrice: 12,
          totalPrice: 120,
          unitProfit: 7,
        },
      ],
      subtotal: 120,
      taxRatePercent: 16,
      taxAmount: 19.2,
      totalAmount: 139.2,
      totalCost: 50,
      netProfit: 70,
      paymentMethod: 'Efectivo',
      paymentStatus: 'Pagado',
    };

    useAppStore.getState().saveSale(sale);

    const state = useAppStore.getState();
    expect(state.sales.find((s) => s.id === 'sale-test')).toEqual(sale);
    // 3 del lote A (agotado) + 7 del lote B
    expect(state.batches.find((b) => b.id === 'batch-a')?.unitsSold).toBe(15);
    expect(state.batches.find((b) => b.id === 'batch-a')?.status).toBe('agotado');
    expect(state.batches.find((b) => b.id === 'batch-b')?.unitsSold).toBe(7);
  });

  it('deleteSale: revierte los lotes y elimina la venta', () => {
    const batches: ProductionBatch[] = [
      {
        id: 'batch-a',
        batchCode: 'LOTE-A',
        date: '2026-11-08',
        productId: 'prod-cookies-15',
        productName: 'Galletas',
        numberOfBatches: 3,
        unitsPerBatch: 5,
        totalUnitsProduced: 15,
        totalSuppliesCost: 75,
        costPerUnit: 5,
        unitsSold: 12,
        status: 'completado',
      },
      {
        id: 'batch-b',
        batchCode: 'LOTE-B',
        date: '2026-11-09',
        productId: 'prod-cookies-15',
        productName: 'Galletas',
        numberOfBatches: 3,
        unitsPerBatch: 5,
        totalUnitsProduced: 15,
        totalSuppliesCost: 75,
        costPerUnit: 5,
        unitsSold: 0,
        status: 'completado',
      },
    ];
    useAppStore.setState({ batches });

    const sale: Sale = {
      id: 'sale-test',
      saleNumber: 'VTA-TEST',
      date: '2026-11-09',
      customerName: 'Cliente Prueba',
      items: [
        {
          productId: 'prod-cookies-15',
          productName: 'Galletas',
          quantity: 10,
          unitCost: 5,
          unitPrice: 12,
          totalPrice: 120,
          unitProfit: 7,
        },
      ],
      subtotal: 120,
      taxRatePercent: 16,
      taxAmount: 19.2,
      totalAmount: 139.2,
      totalCost: 50,
      netProfit: 70,
      paymentMethod: 'Efectivo',
      paymentStatus: 'Pagado',
    };
    useAppStore.getState().saveSale(sale);

    useAppStore.getState().deleteSale('sale-test');

    const state = useAppStore.getState();
    expect(state.sales.find((s) => s.id === 'sale-test')).toBeUndefined();
    const totalAvailable = state.batches.reduce(
      (acc, b) => acc + (b.totalUnitsProduced - b.unitsSold),
      0
    );
    expect(totalAvailable).toBe(18); // vuelve al disponibilidad original
  });

  it('saveWaste: insumo_vencido descuenta el stock del ingrediente', () => {
    useAppStore.getState().saveIngredient({
      id: 'ing-10',
      name: 'Crema para Batir',
      category: 'Lácteos y Grasas',
      purchasePackageQuantity: 1000,
      purchasePackageUnit: 'ml',
      purchaseCost: 98,
      currentStock: 1000,
    });

    const waste = {
      id: 'waste-new',
      date: '2026-06-21',
      type: 'insumo_vencido' as const,
      itemId: 'ing-10',
      itemName: 'Crema para Batir',
      quantity: 250,
      unit: 'ml',
      directCostLost: 24.5,
      potentialRevenueLost: 0,
      reason: 'derrame_accidente' as const,
    };

    useAppStore.getState().saveWaste(waste);

    const state = useAppStore.getState();
    expect(state.wastes.find((w) => w.id === 'waste-new')).toEqual(waste);
    expect(state.ingredients.find((i) => i.id === 'ing-10')?.currentStock).toBe(750);
  });

  it('deleteWaste: insumo_vencido restaura el stock del ingrediente', () => {
    useAppStore.getState().saveIngredient({
      id: 'ing-10',
      name: 'Crema para Batir',
      category: 'Lácteos y Grasas',
      purchasePackageQuantity: 1000,
      purchasePackageUnit: 'ml',
      purchaseCost: 98,
      currentStock: 1000,
    });
    const waste = {
      id: 'waste-new',
      date: '2026-06-21',
      type: 'insumo_vencido' as const,
      itemId: 'ing-10',
      itemName: 'Crema para Batir',
      quantity: 250,
      unit: 'ml',
      directCostLost: 24.5,
      potentialRevenueLost: 0,
      reason: 'derrame_accidente' as const,
    };
    useAppStore.getState().saveWaste(waste);
    expect(useAppStore.getState().ingredients.find((i) => i.id === 'ing-10')?.currentStock).toBe(
      750
    );

    useAppStore.getState().deleteWaste('waste-new');
    expect(useAppStore.getState().ingredients.find((i) => i.id === 'ing-10')?.currentStock).toBe(
      1000
    );
    expect(useAppStore.getState().wastes.find((w) => w.id === 'waste-new')).toBeUndefined();
  });

  it('importBackup: JSON invalido retorna false y no cambia el estado', () => {
    const before = useAppStore.getState();
    const result = useAppStore.getState().importBackup('{invalid json');
    expect(result).toBe(false);
    const after = useAppStore.getState();
    expect(after.ingredients).toEqual(before.ingredients);
    expect(after.business).toEqual(before.business);
  });

  it('importBackup: backup valido reemplaza el estado y retorna true', () => {
    const backup = JSON.stringify({
      version: '1.0',
      business: INITIAL_BUSINESS_PROFILE,
      ingredients: INITIAL_INGREDIENTS,
      products: INITIAL_PRODUCTS,
      batches: INITIAL_BATCHES,
      sales: INITIAL_SALES,
      invoices: INITIAL_INVOICES,
      wastes: INITIAL_WASTES,
    });

    // Cambia el estado primero para verificar que se reemplaza
    useAppStore.getState().clearAllData();

    const result = useAppStore.getState().importBackup(backup);
    expect(result).toBe(true);

    const state = useAppStore.getState();
    expect(state.ingredients.length).toBe(INITIAL_INGREDIENTS.length);
    expect(state.sales.length).toBe(INITIAL_SALES.length);
    expect(state.business.businessName).toBe(INITIAL_BUSINESS_PROFILE.businessName);
  });
});
