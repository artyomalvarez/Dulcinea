import { InventoryLedger } from '../../../application/ports/out/InventoryLedger';
import {
  Id,
  InventoryMovement,
  MovementType,
  StockBalance,
} from '../../../domain/model';
import { KEYS } from './keys';
import { getJSON, setJSON } from './storage';

export class LocalStorageInventoryLedger implements InventoryLedger {
  async append(movement: InventoryMovement): Promise<void> {
    const all = await this.getAll();
    all.push({ ...movement });
    setJSON(KEYS.LEDGER, all);
  }

  async getMovements(ingredientId?: Id): Promise<InventoryMovement[]> {
    const all = await this.getAll();
    if (!ingredientId) return [...all];
    return all.filter((m) => m.ingredientId === ingredientId);
  }

  async getAll(): Promise<InventoryMovement[]> {
    return getJSON<InventoryMovement[]>(KEYS.LEDGER, []);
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

  snapshot(): readonly InventoryMovement[] {
    return getJSON<InventoryMovement[]>(KEYS.LEDGER, []);
  }

  restore(items: readonly InventoryMovement[]): void {
    setJSON(KEYS.LEDGER, items);
  }
}
