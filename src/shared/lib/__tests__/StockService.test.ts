import { describe, it, expect } from 'vitest';
import {
  convertQuantityToTargetUnit,
  deductIngredientsForBatch,
  restoreIngredientsForBatch,
} from '../StockService';
import { Ingredient, Product, ProductionBatch } from '../../../entities';

describe('StockService - Conversión y Descuento por Lotes', () => {
  it('convierte unidades compatibles correctamente y retorna 0 para incompatibles', () => {
    expect(convertQuantityToTargetUnit(500, 'g', 'kg')).toBe(0.5);
    expect(convertQuantityToTargetUnit(250, 'ml', 'l')).toBe(0.25);
    expect(convertQuantityToTargetUnit(6, 'pza', 'docena')).toBe(0.5);
    expect(convertQuantityToTargetUnit(2, 'cda', 'ml')).toBe(30);
    expect(convertQuantityToTargetUnit(100, 'g', 'pza')).toBe(0);
  });

  it('descuenta insumos del inventario de forma inmutable al hornear un lote y restaura al eliminar', () => {
    const ingredients: Ingredient[] = [
      {
        id: 'ing-harina',
        name: 'Harina de Trigo',
        category: 'Harinas y Polvos',
        purchasePackageQuantity: 1,
        purchasePackageUnit: 'kg',
        purchaseCost: 4,
        currentStock: 5,
      },
      {
        id: 'ing-huevo',
        name: 'Huevos',
        category: 'Huevos',
        purchasePackageQuantity: 12,
        purchasePackageUnit: 'pza',
        purchaseCost: 6,
        currentStock: 24,
      },
    ];

    const product: Product = {
      id: 'prod-muffins',
      name: 'Muffins de Vainilla',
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

    const batch: ProductionBatch = {
      id: 'batch-1',
      batchCode: 'LOTE-001',
      date: '2026-12-01',
      productId: 'prod-muffins',
      productName: 'Muffins de Vainilla',
      numberOfBatches: 2.5,
      unitsPerBatch: 12,
      totalUnitsProduced: 30,
      totalSuppliesCost: 7.5,
      costPerUnit: 0.25,
      unitsSold: 0,
      status: 'completado',
    };

    const afterDeduct = deductIngredientsForBatch(batch, product, ingredients);

    // Original array remains untouched
    expect(ingredients[0]?.currentStock).toBe(5);
    expect(ingredients[1]?.currentStock).toBe(24);

    // 250g * 2.5 = 625g = 0.625kg -> 5 - 0.625 = 4.375
    expect(afterDeduct[0]?.currentStock).toBe(4.375);
    // 2 pzas * 2.5 = 5 pzas -> 24 - 5 = 19
    expect(afterDeduct[1]?.currentStock).toBe(19);

    const afterRestore = restoreIngredientsForBatch(batch, product, afterDeduct);
    expect(afterRestore[0]?.currentStock).toBe(5);
    expect(afterRestore[1]?.currentStock).toBe(24);
  });
});
