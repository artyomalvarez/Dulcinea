import {
  Ingredient,
  IngredientCategory,
  Product,
  ProductionBatch,
  UnitOfMeasure,
} from '../model';
import { convertToBaseUnit } from './CostCalculator';

export interface ShoppingListItem {
  readonly ingredient: Ingredient;
  readonly currentStock: number;
  readonly minStockAlert: number;
  readonly deficit: number;
  readonly packagesNeeded: number;
  readonly estimatedCost: number;
  readonly percentOfMin: number;
}

export interface ShoppingListSummary {
  readonly items: ShoppingListItem[];
  readonly totalEstimatedRestockCost: number;
}

/**
 * Normaliza nombres de categoría legacy a las categorías estándar actuales.
 */
export function normalizeCategoryName(raw: string): IngredientCategory {
  if (raw === 'Harinas y Granos') return 'Harinas y Polvos';
  if (raw === 'Azúcares') return 'Azúcares y Endulzantes';
  if (raw === 'Esencias y Frutas') return 'Esencias, Frutas y Sabores';
  return ((raw as IngredientCategory) || 'Otros') as IngredientCategory;
}

/**
 * Indica si un ingrediente está en o por debajo de su umbral de alerta de stock mínimo.
 */
export function isLowStock(ingredient: Ingredient): boolean {
  if (ingredient.minStockAlert === undefined || ingredient.minStockAlert <= 0) {
    return false;
  }
  const current = ingredient.currentStock ?? 0;
  return current <= ingredient.minStockAlert;
}

/**
 * Calcula cuánto falta para alcanzar el umbral de alerta mínima.
 */
export function calculateDeficit(ingredient: Ingredient): number {
  const current = ingredient.currentStock ?? 0;
  const min = ingredient.minStockAlert ?? 0;
  if (min <= 0) return 0;
  return Math.max(0, Math.round((min - current) * 100) / 100);
}

/**
 * Calcula cuántos paquetes de compra se necesitan para cubrir el déficit.
 */
export function calculatePackagesNeeded(ingredient: Ingredient): number {
  const deficit = calculateDeficit(ingredient);
  if (deficit <= 0) return 0;
  const pkgQty = ingredient.purchasePackageQuantity > 0 ? ingredient.purchasePackageQuantity : 1;
  return Math.ceil(deficit / pkgQty);
}

/**
 * Construye la lista de compras de bajo stock con déficit, sugerencia de paquetes y costo estimado.
 */
export function buildShoppingList(ingredients: Ingredient[]): ShoppingListSummary {
  const lowStock = ingredients.filter(isLowStock);

  const items: ShoppingListItem[] = lowStock.map((ing) => {
    const currentStock = ing.currentStock ?? 0;
    const minStockAlert = ing.minStockAlert ?? 0;
    const deficit = calculateDeficit(ing);
    const pkgQty = ing.purchasePackageQuantity > 0 ? ing.purchasePackageQuantity : 1;
    const packagesNeeded = Math.ceil(deficit / pkgQty);
    const estimatedCost = Math.round(packagesNeeded * ing.purchaseCost * 100) / 100;
    const percentOfMin =
      minStockAlert > 0 ? Math.min(100, Math.round((currentStock / minStockAlert) * 100)) : 0;

    return {
      ingredient: ing,
      currentStock,
      minStockAlert,
      deficit,
      packagesNeeded,
      estimatedCost,
      percentOfMin,
    };
  });

  const totalEstimatedRestockCost =
    Math.round(items.reduce((sum, item) => sum + item.estimatedCost, 0) * 100) / 100;

  return { items, totalEstimatedRestockCost };
}

/**
 * Convierte una cantidad de una unidad de medida a otra usando unidades base.
 * Devuelve 0 para dimensiones incompatibles (ej. gramos a piezas).
 */
export function convertQuantityToTargetUnit(
  quantity: number,
  fromUnit: UnitOfMeasure,
  toUnit: UnitOfMeasure
): number {
  if (quantity <= 0) return 0;
  if (fromUnit === toUnit) return quantity;

  const fromBase = convertToBaseUnit(quantity, fromUnit);
  const toBase = convertToBaseUnit(1, toUnit);

  if (toBase.baseValue <= 0) return 0;

  if (fromBase.baseType === toBase.baseType) {
    return Math.round((fromBase.baseValue / toBase.baseValue) * 10000) / 10000;
  }

  // Manejo de cucharadas ('cda'/'cdta') hacia unidades de volumen ('ml'/'l')
  if ((fromUnit === 'cda' || fromUnit === 'cdta') && toBase.baseType === 'volume') {
    const mlQty = quantity * (fromUnit === 'cda' ? 15 : 5);
    return Math.round((mlQty / toBase.baseValue) * 10000) / 10000;
  }

  return 0;
}

function adjustIngredientsForBatch(
  batch: ProductionBatch,
  product: Product | undefined,
  ingredients: Ingredient[],
  direction: -1 | 1
): Ingredient[] {
  if (!product || !product.ingredients || product.ingredients.length === 0) {
    return ingredients;
  }

  const scaleFactor =
    product.batchYieldUnits > 0
      ? batch.totalUnitsProduced / product.batchYieldUnits
      : batch.numberOfBatches;

  if (scaleFactor <= 0) return ingredients;

  return ingredients.map((ing) => {
    const matchingItems = product.ingredients.filter((rec) => rec.ingredientId === ing.id);
    if (matchingItems.length === 0) return ing;

    let delta = 0;
    for (const rec of matchingItems) {
      delta += convertQuantityToTargetUnit(
        rec.quantity * scaleFactor,
        rec.recipeUnit,
        ing.purchasePackageUnit
      );
    }

    if (delta <= 0) return ing;

    const current = ing.currentStock ?? 0;
    const rawNext = current + direction * delta;
    const updatedStock = Math.max(0, Math.round(rawNext * 1000) / 1000);
    return { ...ing, currentStock: updatedStock };
  });
}

/**
 * Descuenta de forma inmutable los ingredientes de la receta del inventario al crear un lote de producción.
 */
export function deductIngredientsForBatch(
  batch: ProductionBatch,
  product: Product | undefined,
  ingredients: Ingredient[]
): Ingredient[] {
  return adjustIngredientsForBatch(batch, product, ingredients, -1);
}

/**
 * Restaura de forma inmutable los ingredientes de la receta al inventario al eliminar un lote de producción.
 */
export function restoreIngredientsForBatch(
  batch: ProductionBatch,
  product: Product | undefined,
  ingredients: Ingredient[]
): Ingredient[] {
  return adjustIngredientsForBatch(batch, product, ingredients, 1);
}

export const StockService = {
  normalizeCategoryName,
  isLowStock,
  calculateDeficit,
  calculatePackagesNeeded,
  buildShoppingList,
  convertQuantityToTargetUnit,
  deductIngredientsForBatch,
  restoreIngredientsForBatch,
};
