import {
  Id,
  Product,
  Ingredient,
  ProductionBatch,
  InventoryMovement,
  MovementType,
  DomainError,
} from '../../domain/model';
import { Result, Ok, Err } from '../../domain/Result';
import {
  ProductRepository,
  BatchRepository,
  IngredientRepository,
  InventoryLedger,
  IdGenerator,
  Clock,
  DocumentNumberGenerator,
  UnitOfWork,
} from '../ports/out';
import { NotFoundError, InsufficientStockError } from '../../domain/errors';
import { convertQuantityToTargetUnit } from '../../domain/services/StockService';

export interface RegisterProductionBatchInput {
  productId: Id;
  numberOfBatches: number;
  unitsPerBatch: number;
  date?: string;
  notes?: string;
  totalSuppliesCost: number;
  costPerUnit: number;
  idempotencyKey?: string;
}

export interface RegisterProductionBatchOutput {
  readonly batch: ProductionBatch;
}

/**
 * Crea un lote de producción de forma atómica:
 * valida receta y existencias, guarda snapshot de ingredientes, descuenta
 * stock y crea el lote dentro de UnitOfWork.
 */
export class RegisterProductionBatch {
  private readonly idempotency = new Map<string, RegisterProductionBatchOutput>();

  constructor(
    private readonly productRepository: ProductRepository,
    private readonly batchRepository: BatchRepository,
    private readonly ingredientRepository: IngredientRepository,
    private readonly ledger: InventoryLedger,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
    private readonly numbers: DocumentNumberGenerator,
    private readonly uow: UnitOfWork
  ) {}

  async execute(
    input: RegisterProductionBatchInput
  ): Promise<Result<RegisterProductionBatchOutput, DomainError>> {
    if (input.idempotencyKey && this.idempotency.has(input.idempotencyKey)) {
      return Ok(this.idempotency.get(input.idempotencyKey)!);
    }

    return this.uow.run(async () => {
      const product = await this.productRepository.getById(input.productId);
      if (!product) return Err(new NotFoundError('Producto', input.productId));

      const date = input.date ?? this.clock.today().toISODate();
      const totalUnitsProduced = input.numberOfBatches * input.unitsPerBatch;
      const scaleFactor = input.numberOfBatches;

      const ingredients = await this.ingredientRepository.getAll();
      const requiredByIngredient = new Map<
        string,
        { ingredient: Ingredient; quantity: number }
      >();

      for (const rec of product.ingredients) {
        const ing = ingredients.find((i) => i.id === rec.ingredientId);
        if (!ing) continue;
        const qty = convertQuantityToTargetUnit(
          rec.quantity * scaleFactor,
          rec.recipeUnit,
          ing.purchasePackageUnit
        );
        const existing = requiredByIngredient.get(rec.ingredientId);
        if (existing) existing.quantity += qty;
        else requiredByIngredient.set(rec.ingredientId, { ingredient: ing, quantity: qty });
      }

      // Reglas de negocio: validar stock suficiente ANTES de mutar nada.
      for (const { ingredient, quantity } of requiredByIngredient.values()) {
        if (ingredient.currentStock < quantity) {
          return Err(
            new InsufficientStockError(ingredient.id, quantity, ingredient.currentStock)
          );
        }
      }

      // Descontar stock.
      let updatedIngredients = ingredients;
      for (const { ingredient, quantity } of requiredByIngredient.values()) {
        updatedIngredients = updatedIngredients.map((i) =>
          i.id === ingredient.id ? { ...i, currentStock: i.currentStock - quantity } : i
        );
      }
      for (const ing of updatedIngredients) await this.ingredientRepository.save(ing);

      const year = date.slice(0, 4);
      const seq = await this.numbers.nextNumber(`LOTE-${year}`);
      const batchCode = `LOTE-${year}-${String(seq).padStart(3, '0')}`;
      const id = this.idGenerator.generate();

      const recipeSnapshot = product.ingredients.map((rec) => ({
        ingredientId: rec.ingredientId,
        name: rec.name,
        quantity: rec.quantity * scaleFactor,
        unit: rec.recipeUnit,
        cost: rec.calculatedCost * scaleFactor,
      }));

      const batch: ProductionBatch = {
        id,
        batchCode,
        date,
        productId: input.productId,
        productName: product.name,
        numberOfBatches: input.numberOfBatches,
        unitsPerBatch: input.unitsPerBatch,
        totalUnitsProduced,
        totalSuppliesCost: input.totalSuppliesCost,
        costPerUnit: input.costPerUnit,
        unitsSold: 0,
        status: totalUnitsProduced > 0 ? 'completado' : 'en_proceso',
        notes: input.notes,
        recipeSnapshot,
      };

      for (const { ingredient, quantity } of requiredByIngredient.values()) {
        await this.ledger.append({
          id: this.idGenerator.generate(),
          type: 'exit_batch',
          date,
          ingredientId: ingredient.id,
          batchId: id,
          quantity,
          unit: ingredient.purchasePackageUnit,
        });
      }

      await this.batchRepository.save(batch);

      const output: RegisterProductionBatchOutput = { batch };
      if (input.idempotencyKey) this.idempotency.set(input.idempotencyKey, output);
      return Ok(output);
    });
  }
}
