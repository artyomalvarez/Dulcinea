import {
  Id,
  WasteRecord,
  DomainError,
} from '../../domain/model';
import { Result, Ok, Err } from '../../domain/Result';
import {
  WasteRepository,
  IngredientRepository,
  InventoryLedger,
  IdGenerator,
  Clock,
  UnitOfWork,
} from '../ports/out';
import { NotFoundError } from '../../domain/errors';

export interface DeleteWasteInput {
  readonly wasteId: Id;
}

export interface DeleteWasteOutput {
  readonly waste: WasteRecord;
}

/**
 * Elimina una merma y, si era de insumo, restaura el stock y el ledger.
 */
export class DeleteWaste {
  constructor(
    private readonly wasteRepository: WasteRepository,
    private readonly ingredientRepository: IngredientRepository,
    private readonly ledger: InventoryLedger,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
    private readonly uow: UnitOfWork
  ) {}

  async execute(input: DeleteWasteInput): Promise<Result<DeleteWasteOutput, DomainError>> {
    return this.uow.run(async () => {
      const waste = await this.wasteRepository.getById(input.wasteId);
      if (!waste) return Err(new NotFoundError('Merma', input.wasteId));

      const date = this.clock.today().toISODate();

      if (waste.type === 'insumo_vencido' && waste.itemId) {
        const ing = await this.ingredientRepository.getById(waste.itemId);
        if (ing) {
          await this.ingredientRepository.save({
            ...ing,
            currentStock: ing.currentStock + waste.quantity,
          });
          await this.ledger.append({
            id: this.idGenerator.generate(),
            type: 'reversal',
            date,
            ingredientId: waste.itemId,
            quantity: waste.quantity,
            unit: waste.unit,
            referenceId: waste.id,
          });
        }
      }

      await this.wasteRepository.delete(waste.id);
      return Ok({ waste });
    });
  }
}
