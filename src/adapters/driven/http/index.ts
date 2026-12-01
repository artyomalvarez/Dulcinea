import { LocalStorageAdapters } from '../../driven/local-storage';
import { BusinessRuleError } from '../../../domain/errors';
import {
  IngredientRepository,
  ProductRepository,
  BatchRepository,
  SaleRepository,
  InvoiceRepository,
  WasteRepository,
  BusinessRepository,
} from '../../../application/ports/out';
import { InventoryLedger } from '../../../application/ports/out/InventoryLedger';
import { IdGenerator } from '../../../application/ports/out/IdGenerator';
import { Clock } from '../../../application/ports/out/Clock';
import { DocumentNumberGenerator } from '../../../application/ports/out/DocumentNumberGenerator';
import { BackupPort } from '../../../application/ports/out/BackupPort';
import { UnitOfWork } from '../../../application/ports/out/UnitOfWork';
import { HttpClient } from './HttpClient';
import { HttpSaleRepository } from './SaleRepository';
import { notImplementedRepository } from './notImplemented';

export function createHttpAdapters(): LocalStorageAdapters {
  const http = new HttpClient();
  const sales: SaleRepository = new HttpSaleRepository(http);
  const notImpl = <T>() => notImplementedRepository<T>();

  return {
    ingredients: notImpl<IngredientRepository>(),
    products: notImpl<ProductRepository>(),
    batches: notImpl<BatchRepository>(),
    sales,
    invoices: notImpl<InvoiceRepository>(),
    wastes: notImpl<WasteRepository>(),
    business: notImpl<BusinessRepository>(),
    ledger: notImpl<InventoryLedger>(),
    idGenerator: notImpl<IdGenerator>(),
    clock: notImpl<Clock>(),
    numbers: notImpl<DocumentNumberGenerator>(),
    backup: notImpl<BackupPort>(),
    unitOfWork: {
      run: <T>(fn: () => Promise<T>): Promise<T> => {
        throw new BusinessRuleError('HTTP_ADAPTER_PENDING', 'UnitOfWork HTTP no implementado.');
      },
    },
  };
}
