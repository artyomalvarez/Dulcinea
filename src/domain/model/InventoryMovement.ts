import { Id } from './Id';

export type MovementType =
  | 'entry'        // entrada de stock (compra o producción)
  | 'exit_batch'   // salida por consumo en producción
  | 'exit_waste'   // salida por merma de insumo
  | 'exit_sale'    // salida por venta
  | 'adjustment'   // ajuste manual de inventario
  | 'reversal';    // reversión de un movimiento anterior

export interface InventoryMovement {
  readonly id: Id;
  readonly type: MovementType;
  readonly date: string; // YYYY-MM-DD
  readonly ingredientId?: Id; // insumo afectado (si aplica)
  readonly batchId?: Id; // lote relacionado (entrada/salida por producción)
  readonly saleId?: Id; // venta relacionada (salida por venta)
  readonly wasteId?: Id; // merma relacionada (salida por merma)
  readonly quantity: number; // cantidad movida (positiva)
  readonly unit: string;
  readonly unitCost?: number; // costo unitario en el momento del movimiento
  readonly referenceId?: Id; // id del movimiento original que se revierte
  readonly notes?: string;
}

export interface StockBalance {
  readonly ingredientId: Id;
  readonly quantity: number; // saldo actual en unidad de compra del insumo
  readonly unit: string;
  readonly updatedAt: string; // YYYY-MM-DD
}
