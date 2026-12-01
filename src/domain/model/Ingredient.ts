import { Id } from './Id';
import { UnitOfMeasure } from './UnitOfMeasure';

/**
 * Categoría normalizada de un insumo.
 * Las categorías legacy ('Harinas y Granos', 'Azúcares', 'Esencias y Frutas')
 * se normalizan en el adaptador de lectura, no en el dominio (ADR-001).
 */
export type IngredientCategory =
  | 'Harinas y Polvos'
  | 'Lácteos y Grasas'
  | 'Decoraciones y Coberturas'
  | 'Azúcares y Endulzantes'
  | 'Chocolates y Cacaos'
  | 'Huevos'
  | 'Esencias, Frutas y Sabores'
  | 'Empaque y Presentación'
  | 'Otros';

export interface Ingredient {
  readonly id: Id;
  readonly name: string;
  readonly category: IngredientCategory;
  readonly purchasePackageQuantity: number; // ej. 1000 para 1 kg de harina
  readonly purchasePackageUnit: UnitOfMeasure;
  readonly purchaseCost: number; // ej. 35.00 por 1000 g
  readonly currentStock: number; // stock actual en purchasePackageUnit
  readonly minStockAlert?: number;
  readonly notes?: string;
}
