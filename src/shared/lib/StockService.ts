import {
  Ingredient,
  IngredientCategory,
  Product,
  ProductionBatch,
  UnitOfMeasure,
} from '../../entities';
import {
  Ingredient as DomainIngredient,
  Product as DomainProduct,
  ProductionBatch as DomainProductionBatch,
} from '../../domain/model';
import {
  StockService as DomainStockService,
  convertQuantityToTargetUnit,
} from '../../domain/services/StockService';

export interface ShoppingListItem {
  ingredient: Ingredient;
  currentStock: number;
  minStockAlert: number;
  deficit: number;
  packagesNeeded: number;
  estimatedCost: number;
  percentOfMin: number;
}

export interface ShoppingListSummary {
  items: ShoppingListItem[];
  totalEstimatedRestockCost: number;
}

export function normalizeCategoryName(raw: string): IngredientCategory {
  return DomainStockService.normalizeCategoryName(raw) as IngredientCategory;
}

export function isLowStock(ingredient: Ingredient): boolean {
  return DomainStockService.isLowStock(ingredient as unknown as DomainIngredient);
}

export function calculateDeficit(ingredient: Ingredient): number {
  return DomainStockService.calculateDeficit(ingredient as unknown as DomainIngredient);
}

export function calculatePackagesNeeded(ingredient: Ingredient): number {
  return DomainStockService.calculatePackagesNeeded(ingredient as unknown as DomainIngredient);
}

export function buildShoppingList(ingredients: Ingredient[]): ShoppingListSummary {
  return DomainStockService.buildShoppingList(
    ingredients as unknown as DomainIngredient[]
  ) as unknown as ShoppingListSummary;
}

export { convertQuantityToTargetUnit };

export function deductIngredientsForBatch(
  batch: ProductionBatch,
  product: Product | undefined,
  ingredients: Ingredient[]
): Ingredient[] {
  return DomainStockService.deductIngredientsForBatch(
    batch as unknown as DomainProductionBatch,
    product as unknown as DomainProduct | undefined,
    ingredients as unknown as DomainIngredient[]
  ) as unknown as Ingredient[];
}

export function restoreIngredientsForBatch(
  batch: ProductionBatch,
  product: Product | undefined,
  ingredients: Ingredient[]
): Ingredient[] {
  return DomainStockService.restoreIngredientsForBatch(
    batch as unknown as DomainProductionBatch,
    product as unknown as DomainProduct | undefined,
    ingredients as unknown as DomainIngredient[]
  ) as unknown as Ingredient[];
}

// Re-export explícito de tipos usados para compatibilidad
export type { UnitOfMeasure };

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
