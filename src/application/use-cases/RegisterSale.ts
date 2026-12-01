import {
  Id,
  Sale,
  SaleLine,
  SaleAllocation,
  ProductionBatch,
  InventoryMovement,
  DomainError,
} from '../../domain/model';
import { Result, Ok, Err } from '../../domain/Result';
import {
  SaleRepository,
  BatchRepository,
  ProductRepository,
  InventoryLedger,
  IdGenerator,
  Clock,
  DocumentNumberGenerator,
  UnitOfWork,
} from '../ports/out';
import { NotFoundError, InsufficientStockError } from '../../domain/errors';
import { allocateFifo } from '../../domain/services/FifoAllocator';
import { calculateSaleTotals } from '../../domain/services/SalesService';

export interface SaleItemInput {
  readonly productId: Id;
  readonly quantity: number;
  readonly unitCost: number;
  readonly unitPrice: number;
}

export interface RegisterSaleInput {
  readonly customerName: string;
  readonly customerPhone?: string;
  readonly customerEmail?: string;
  readonly items: SaleItemInput[];
  readonly subtotal: number;
  readonly taxRatePercent: number;
  readonly taxAmount: number;
  readonly totalAmount: number;
  readonly totalCost: number;
  readonly netProfit: number;
  readonly paymentMethod: 'Efectivo' | 'Transferencia' | 'Tarjeta' | 'Link de Pago' | 'Otro';
  readonly paymentStatus: 'Pagado' | 'Anticipo' | 'Pendiente';
  readonly notes?: string;
  readonly idempotencyKey?: string;
}

export interface RegisterSaleOutput {
  readonly sale: Sale;
}

/**
 * Registra una venta de forma atómica:
 * valida stock con FIFO (lote más antiguo primero), rechaza TODA la venta con
 * InsufficientStockError si no alcanza, guarda la asignación venta→lote para
 * reversión exacta y descuenta los lotes dentro de UnitOfWork.
 */
export class RegisterSale {
  private readonly idempotency = new Map<string, RegisterSaleOutput>();

  constructor(
    private readonly saleRepository: SaleRepository,
    private readonly batchRepository: BatchRepository,
    private readonly productRepository: ProductRepository,
    private readonly ledger: InventoryLedger,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
    private readonly numbers: DocumentNumberGenerator,
    private readonly uow: UnitOfWork
  ) {}

  async execute(input: RegisterSaleInput): Promise<Result<RegisterSaleOutput, DomainError>> {
    if (input.idempotencyKey && this.idempotency.has(input.idempotencyKey)) {
      return Ok(this.idempotency.get(input.idempotencyKey)!);
    }

    return this.uow.run(async () => {
      // 1. Validar productos existentes.
      for (const item of input.items) {
        const product = await this.productRepository.getById(item.productId);
        if (!product) return Err(new NotFoundError('Producto', item.productId));
      }

      // 2. Lotes disponibles.
      const batches = await this.batchRepository.getAll();

      // 3. Asignación FIFO: rechaza TODA la venta si no cubre la cantidad.
      const saleTmp = {
        id: this.idGenerator.generate(),
        saleNumber: 'tmp',
        date: this.clock.today().toISODate(),
        customerName: input.customerName,
        items: input.items.map((it) => ({
          productId: it.productId,
          productName: '',
          quantity: it.quantity,
          unitCost: it.unitCost,
          unitPrice: it.unitPrice,
          totalPrice: it.quantity * it.unitPrice,
          unitProfit: it.unitPrice - it.unitCost,
        })),
        subtotal: 0,
        taxRatePercent: 0,
        taxAmount: 0,
        totalAmount: 0,
        totalCost: 0,
        netProfit: 0,
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentStatus,
        allocations: [],
      } as Sale;
      const allocation = allocateFifo(saleTmp, batches);

      if (!allocation.covered) {
        const firstProductId = input.items[0]?.productId ?? 'venta';
        return Err(new InsufficientStockError(firstProductId, 1, 0));
      }

      // 4. Aplicar descuentos a los lotes (inmutable) y preparar movimientos + asignaciones.
      const remainingByBatch = new Map<string, number>();
      for (const b of batches) remainingByBatch.set(b.id, b.totalUnitsProduced - b.unitsSold);

      const takesByBatch = new Map<string, number>();
      for (const itemAlloc of allocation.allocations) {
        for (const ba of itemAlloc.allocations) {
          const current = takesByBatch.get(ba.batchId) ?? 0;
          takesByBatch.set(ba.batchId, current + ba.units);
        }
      }

      const updatedBatches = batches.map((b) => {
        const take = takesByBatch.get(b.id) ?? 0;
        const actualTake = Math.min(take, remainingByBatch.get(b.id) ?? 0);
        const newUnitsSold = b.unitsSold + actualTake;
        const status: 'completado' | 'agotado' =
          newUnitsSold >= b.totalUnitsProduced ? 'agotado' : 'completado';
        return { ...b, unitsSold: newUnitsSold, status };
      });

      const finalAllocations: SaleAllocation[] = [];
      const movements: InventoryMovement[] = [];
      const unitPriceByProduct = new Map(
        input.items.map((it) => [it.productId, it.unitPrice])
      );
      const date = this.clock.today().toISODate();

      for (const itemAlloc of allocation.allocations) {
        for (const ba of itemAlloc.allocations) {
          const batch = updatedBatches.find((b) => b.id === ba.batchId);
          if (!batch) continue;
          const take = Math.min(ba.units, remainingByBatch.get(batch.id) ?? 0);
          remainingByBatch.set(batch.id, (remainingByBatch.get(batch.id) ?? 0) - take);
          finalAllocations.push({
            batchId: batch.id,
            units: take,
            unitPrice: unitPriceByProduct.get(batch.productId) ?? 0,
          });
          movements.push({
            id: this.idGenerator.generate(),
            type: 'exit_sale',
            date,
            batchId: batch.id,
            quantity: take,
            unit: '',
          });
        }
      }

      // 5. Totales de la venta.
      const lines: SaleLine[] = input.items.map((it) => ({
        productId: it.productId,
        productName: '',
        quantity: it.quantity,
        unitCost: it.unitCost,
        unitPrice: it.unitPrice,
        totalPrice: it.quantity * it.unitPrice,
        unitProfit: it.unitPrice - it.unitCost,
      }));
      const totals = calculateSaleTotals(lines, input.taxRatePercent);

      const year = this.clock.today().toISODate().slice(0, 4);
      const seq = await this.numbers.nextNumber(`VTA-${year}`);
      const saleNumber = `VTA-${String(seq).padStart(3, '0')}`;
      const id = this.idGenerator.generate();

      const sale: Sale = {
        id,
        saleNumber,
        date,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
        items: lines,
        subtotal: totals.subtotal,
        taxRatePercent: input.taxRatePercent,
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
        totalCost: totals.totalCost,
        netProfit: totals.netProfit,
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentStatus,
        notes: input.notes,
        allocations: finalAllocations,
      };

      for (const m of movements) await this.ledger.append(m);
      for (const b of updatedBatches) await this.batchRepository.save(b);
      await this.saleRepository.save(sale);

      const output: RegisterSaleOutput = { sale };
      if (input.idempotencyKey) this.idempotency.set(input.idempotencyKey, output);
      return Ok(output);
    });
  }
}
