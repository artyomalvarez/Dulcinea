import { Id, Ingredient, DomainError } from '../../domain/model';
import { Result, Ok, Err } from '../../domain/Result';
import {
  IngredientRepository,
  InventoryLedger,
  IdGenerator,
  Clock,
  UnitOfWork,
} from '../ports/out';
import { NotFoundError } from '../../domain/errors';

export interface AdjustIngredientStockInput {
  readonly ingredientId: Id;
  readonly newStock: number;
}

export interface AdjustIngredientStockOutput {
  readonly ingredient: Ingredient;
}

/**
 * Ajusta el stock de un insumo y registra el movimiento de ajuste en el ledger.
 */
export class AdjustIngredientStock {
  constructor(
    private readonly ingredientRepository: IngredientRepository,
    private readonly ledger: InventoryLedger,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
    private readonly uow: UnitOfWork
  ) {}

  async execute(
    input: AdjustIngredientStockInput
  ): Promise<Result<AdjustIngredientStockOutput, DomainError>> {
    return this.uow.run(async () => {
      const ing = await this.ingredientRepository.getById(input.ingredientId);
      if (!ing) return Err(new NotFoundError('Insumo', input.ingredientId));

      const previous = ing.currentStock;
      const delta = input.newStock - previous;
      await this.ingredientRepository.save({ ...ing, currentStock: input.newStock });

      if (delta !== 0) {
        await this.ledger.append({
          id: this.idGenerator.generate(),
          type: delta > 0 ? 'entry' : 'adjustment',
          date: this.clock.today().toISODate(),
          ingredientId: ing.id,
          quantity: Math.abs(delta),
          unit: ing.purchasePackageUnit,
        });
      }

      return Ok({ ingredient: { ...ing, currentStock: input.newStock } });
    });
  }
}
