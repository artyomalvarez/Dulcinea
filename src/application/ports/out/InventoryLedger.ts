import { Id, InventoryMovement, StockBalance } from '../../../domain/model';

/** Libro de movimientos de inventario inmutable (ADR-005). */
export interface InventoryLedger {
  append(movement: InventoryMovement): Promise<void>;
  getMovements(ingredientId?: Id): Promise<InventoryMovement[]>;
  getBalance(ingredientId: Id): Promise<StockBalance | null>;
}
