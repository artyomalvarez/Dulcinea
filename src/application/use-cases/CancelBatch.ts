import {
  Id,
  ProductionBatch,
  Ingredient,
  InventoryMovement,
  MovementType,
  DomainError,
} from '../../domain/model';
import { Result, Ok, Err } from '../../domain/Result';
import {
  BatchRepository,
  IngredientRepository,
  InventoryLedger,
  IdGenerator,
  Clock,
  UnitOfWork,
} from '../ports/out';
import { NotFoundError } from '../../domain/errors';

export interface CancelBatchInput {
  readonly batchId: Id;
}

export interface CancelBatchOutput {
  readonly batch: ProductionBatch;
}

/**
 * Cancela un lote restaurando los insumos a partir del SNAPSHOT guardado al
 * producir (no la receta actual), y revierte los movimientos de ledger.
 */
export class CancelBatch {
  constructor(
    private readonly batchRepository: BatchRepository,
    private readonly ingredientRepository: IngredientRepository,
    private readonly ledger: InventoryLedger,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
    private readonly uow: UnitOfWork
  ) {}

  async execute(input: CancelBatchInput): Promise<Result<CancelBatchOutput, DomainError>> {
    return this.uow.run(async () => {
      const batch = await this.batchRepository.getById(input.batchId);
      if (!batch) return Err(new NotFoundError('Lote', input.batchId));

      const date = this.clock.today().toISODate();

      // Restaurar stock usando el snapshot de la producción (no la receta actual).
      const ingredients = await this.ingredientRepository.getAll();
      let updatedIngredients = ingredients;
      for (const snap of batch.recipeSnapshot ?? []) {
        const ing = updatedIngredients.find((i) => i.id === snap.ingredientId);
        if (!ing) continue;
        updatedIngredients = updatedIngredients.map((i) =>
          i.id === ing.id ? { ...i, currentStock: i.currentStock + snap.quantity } : i
        );
      }
      for (const ing of updatedIngredients) await this.ingredientRepository.save(ing);

      // Movimiento de reversión en el ledger (historial conservado).
      for (const snap of batch.recipeSnapshot ?? []) {
        await this.ledger.append({
          id: this.idGenerator.generate(),
          type: 'reversal',
          date,
          ingredientId: snap.ingredientId,
          batchId: batch.id,
          quantity: snap.quantity,
          unit: snap.unit,
          referenceId: batch.id,
        });
      }

      await this.batchRepository.delete(batch.id);

      return Ok({ batch });
    });
  }
}
