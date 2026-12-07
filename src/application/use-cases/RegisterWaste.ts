import {
  Id,
  WasteRecord,
  InventoryMovement,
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
import { NotFoundError, InsufficientStockError } from '../../domain/errors';

export interface RegisterWasteInput {
  readonly itemId?: Id;
  readonly itemName: string;
  readonly quantity: number;
  readonly unit: string;
  readonly directCostLost: number;
  readonly potentialRevenueLost: number;
  readonly type: 'producto_danado' | 'insumo_vencido' | 'merma_proceso';
  readonly reason: string;
  readonly notes?: string;
  readonly date?: string;
  readonly idempotencyKey?: string;
}

export interface RegisterWasteOutput {
  readonly waste: WasteRecord;
}

/**
 * Registra una merma de forma atómica: guarda la merma y, si es de insumo,
 * descuenta el stock y anota el movimiento de ledger.
 */
export class RegisterWaste {
  private readonly idempotency = new Map<string, RegisterWasteOutput>();

  constructor(
    private readonly wasteRepository: WasteRepository,
    private readonly ingredientRepository: IngredientRepository,
    private readonly ledger: InventoryLedger,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
    private readonly uow: UnitOfWork
  ) {}

  async execute(input: RegisterWasteInput): Promise<Result<RegisterWasteOutput, DomainError>> {
    if (input.idempotencyKey && this.idempotency.has(input.idempotencyKey)) {
      return Ok(this.idempotency.get(input.idempotencyKey)!);
    }

    return this.uow.run(async () => {
      const date = input.date ?? this.clock.today().toISODate();
      const id = this.idGenerator.generate();

      const waste: WasteRecord = {
        id,
        date,
        type: input.type,
        itemId: input.itemId,
        itemName: input.itemName,
        quantity: input.quantity,
        unit: input.unit,
        directCostLost: input.directCostLost,
        potentialRevenueLost: input.potentialRevenueLost,
        reason: input.reason as any,
        notes: input.notes,
      };

      // Si es merma de insumo, descontar stock y anotar movimiento.
      if (input.type === 'insumo_vencido' && input.itemId) {
        const ing = await this.ingredientRepository.getById(input.itemId);
        if (!ing) return Err(new NotFoundError('Insumo', input.itemId));
        if (ing.currentStock < input.quantity) {
          return Err(
            new InsufficientStockError(input.itemId, input.quantity, ing.currentStock)
          );
        }
        await this.ingredientRepository.save({
          ...ing,
          currentStock: ing.currentStock - input.quantity,
        });
        await this.ledger.append({
          id: this.idGenerator.generate(),
          type: 'exit_waste',
          date,
          ingredientId: input.itemId,
          quantity: input.quantity,
          unit: input.unit,
        });
      }

      await this.wasteRepository.save(waste);
      const output: RegisterWasteOutput = { waste };
      if (input.idempotencyKey) this.idempotency.set(input.idempotencyKey, output);
      return Ok(output);
    });
  }
}
