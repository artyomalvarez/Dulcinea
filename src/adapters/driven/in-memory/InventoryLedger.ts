import { InventoryLedger } from '../../../application/ports/out/InventoryLedger';
import {
  Id,
  InventoryMovement,
  MovementType,
  StockBalance,
} from '../../../domain/model';

export class InMemoryInventoryLedger implements InventoryLedger {
  private readonly movements: InventoryMovement[] = [];

  async append(movement: InventoryMovement): Promise<void> {
    this.movements.push({ ...movement });
  }

  async getMovements(ingredientId?: Id): Promise<InventoryMovement[]> {
    if (!ingredientId) return [...this.movements];
    return this.movements.filter((m) => m.ingredientId === ingredientId);
  }

  async getBalance(ingredientId: Id): Promise<StockBalance | null> {
    const movements = await this.getMovements(ingredientId);
    let quantity = 0;
    let unit = '';
    for (const m of movements) {
      unit = m.unit;
      switch (m.type) {
        case 'entry':
          quantity += m.quantity;
          break;
        case 'exit_batch':
        case 'exit_waste':
        case 'exit_sale':
          quantity -= m.quantity;
          break;
        case 'adjustment':
          quantity += m.quantity;
          break;
        case 'reversal':
          quantity -= m.quantity;
          break;
      }
    }
    return {
      ingredientId,
      quantity,
      unit,
      updatedAt: movements.length > 0 ? movements[movements.length - 1]!.date : '',
    };
  }

  async clear(): Promise<void> {
    this.movements.length = 0;
  }

  snapshot(): readonly InventoryMovement[] {
    return [...this.movements];
  }

  restore(movements: readonly InventoryMovement[]): void {
    this.movements.length = 0;
    this.movements.push(...movements);
  }
}
