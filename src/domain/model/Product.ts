import { Id } from './Id';
import { UnitOfMeasure } from './UnitOfMeasure';

export type ProductCategory =
  | 'Pasteles'
  | 'Galletas'
  | 'Cupcakes'
  | 'Postres Fríos'
  | 'Panadería'
  | 'Bocaditos y Tartas';

export interface RecipeIngredient {
  readonly ingredientId: Id;
  readonly name: string;
  readonly quantity: number; // en recipeUnit
  readonly recipeUnit: UnitOfMeasure;
  readonly calculatedCost: number; // costo calculado a partir del costo de compra del insumo
}

export interface Product {
  readonly id: Id;
  readonly name: string;
  readonly category: ProductCategory;
  readonly description?: string;
  readonly ingredients: RecipeIngredient[];
  readonly otherDirectCosts: number; // empaque, cintas, capacillos, gas/luz estimado por lote
  readonly batchYieldUnits: number; // cuántas unidades vendibles rinde la receta
  readonly yieldUnitName: string; // ej. 'unidades', 'porciones', 'cajas', 'docenas'
  readonly suggestedMarginPercent: number; // ej. 50%
  readonly sellingPrice: number; // precio de venta por unidad
  readonly notes?: string;
  readonly imageUrl?: string;
}
