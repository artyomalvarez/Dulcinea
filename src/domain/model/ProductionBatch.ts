import { Id } from './Id';

export type BatchStatus = 'completado' | 'en_proceso' | 'agotado';

export interface ProductionBatch {
  readonly id: Id;
  readonly batchCode: string; // ej. LOTE-2026-001
  readonly date: string; // YYYY-MM-DD
  readonly productId: Id;
  readonly productName: string;
  readonly numberOfBatches: number; // ej. 3 recetas preparadas
  readonly unitsPerBatch: number; // ej. 5 unidades por receta
  readonly totalUnitsProduced: number; // numberOfBatches * unitsPerBatch
  readonly totalSuppliesCost: number; // ej. 75 costo total
  readonly costPerUnit: number; // totalSuppliesCost / totalUnitsProduced
  readonly unitsSold: number; // cuántas de este lote están vendidas
  readonly notes?: string;
  readonly status: BatchStatus;

  /** Snapshot de ingredientes usados al producir (para reversión exacta). */
  readonly recipeSnapshot?: RecipeSnapshot[];
}

export interface RecipeSnapshot {
  readonly ingredientId: Id;
  readonly name: string;
  readonly quantity: number;
  readonly unit: string;
  readonly cost: number;
}
