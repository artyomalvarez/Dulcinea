import { ProductionBatch, Sale } from '../../entities';
import {
  ProductionBatch as DomainProductionBatch,
  Sale as DomainSale,
} from '../../domain/model';
import {
  calculateSaleItemTotals,
  calculateSaleTotals,
  applySaleToBatches as domainApplySaleToBatches,
  revertSaleFromBatches as domainRevertSaleFromBatches,
  type SaleItemTotals,
  type SaleTotals,
} from '../../domain/services/SalesService';

export { calculateSaleItemTotals, calculateSaleTotals, type SaleItemTotals, type SaleTotals };

export const applySaleToBatches = (
  sale: Sale,
  batches: ProductionBatch[]
): ProductionBatch[] =>
  domainApplySaleToBatches(
    { ...sale, allocations: [] } as unknown as DomainSale,
    batches as unknown as DomainProductionBatch[]
  ) as unknown as ProductionBatch[];

export const revertSaleFromBatches = (
  sale: Sale,
  batches: ProductionBatch[]
): ProductionBatch[] =>
  domainRevertSaleFromBatches(
    { ...sale, allocations: [] } as unknown as DomainSale,
    batches as unknown as DomainProductionBatch[]
  ) as unknown as ProductionBatch[];

export const SalesService = {
  calculateSaleItemTotals,
  calculateSaleTotals,
  applySaleToBatches,
  revertSaleFromBatches,
};
