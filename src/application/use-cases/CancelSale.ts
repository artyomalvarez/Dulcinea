import {
  Id,
  Sale,
  InventoryMovement,
  DomainError,
} from '../../domain/model';
import { Result, Ok, Err } from '../../domain/Result';
import {
  SaleRepository,
  BatchRepository,
  InventoryLedger,
  IdGenerator,
  Clock,
  UnitOfWork,
} from '../ports/out';
import { NotFoundError } from '../../domain/errors';

export interface CancelSaleInput {
  readonly saleId: Id;
}

export interface CancelSaleOutput {
  readonly sale: Sale;
}

/**
 * Cancela una venta revirtiendo los movimientos originales (asignación
 * venta→lote guardada), no recalculando contra el stock actual.
 */
export class CancelSale {
  constructor(
    private readonly saleRepository: SaleRepository,
    private readonly batchRepository: BatchRepository,
    private readonly ledger: InventoryLedger,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
    private readonly uow: UnitOfWork
  ) {}

  async execute(input: CancelSaleInput): Promise<Result<CancelSaleOutput, DomainError>> {
    return this.uow.run(async () => {
      const sale = await this.saleRepository.getById(input.saleId);
      if (!sale) return Err(new NotFoundError('Venta', input.saleId));

      const date = this.clock.today().toISODate();
      const batches = await this.batchRepository.getAll();

      const restoreByBatch = new Map<string, number>();
      for (const alloc of sale.allocations) {
        const current = restoreByBatch.get(alloc.batchId) ?? 0;
        restoreByBatch.set(alloc.batchId, current + alloc.units);
      }

      const updatedBatches = batches.map((b) => {
        const unitsToRestore = restoreByBatch.get(b.id) ?? 0;
        const newUnitsSold = Math.max(0, b.unitsSold - unitsToRestore);
        const status: 'completado' | 'agotado' =
          newUnitsSold >= b.totalUnitsProduced ? 'agotado' : 'completado';
        return { ...b, unitsSold: newUnitsSold, status };
      });

      for (const alloc of sale.allocations) {
        await this.ledger.append({
          id: this.idGenerator.generate(),
          type: 'reversal',
          date,
          saleId: sale.id,
          batchId: alloc.batchId,
          quantity: alloc.units,
          unit: '',
          referenceId: sale.id,
        });
      }

      for (const b of updatedBatches) await this.batchRepository.save(b);
      await this.saleRepository.delete(sale.id);

      return Ok({ sale });
    });
  }
}
