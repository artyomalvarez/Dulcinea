import type { LocalStorageAdapters } from '../../driven/local-storage';
import { HttpClient } from './HttpClient';
import {
  HttpBackupPort,
  HttpBatchRepository,
  HttpBusinessRepository,
  HttpClock,
  HttpDocumentNumberGenerator,
  HttpIdGenerator,
  HttpIngredientRepository,
  HttpInventoryLedger,
  HttpInvoiceRepository,
  HttpProductRepository,
  HttpUnitOfWork,
  HttpWasteRepository,
} from './Repositories';
import { HttpSaleRepository } from './SaleRepository';

export function createHttpAdapters(http: HttpClient = new HttpClient()): LocalStorageAdapters {
  const ingredients = new HttpIngredientRepository(http);

  return {
    ingredients,
    products: new HttpProductRepository(http),
    batches: new HttpBatchRepository(http),
    sales: new HttpSaleRepository(http),
    invoices: new HttpInvoiceRepository(http),
    wastes: new HttpWasteRepository(http),
    business: new HttpBusinessRepository(http),
    ledger: new HttpInventoryLedger(http, ingredients),
    idGenerator: new HttpIdGenerator(),
    clock: new HttpClock(),
    numbers: new HttpDocumentNumberGenerator(),
    backup: new HttpBackupPort(http),
    unitOfWork: new HttpUnitOfWork(),
  };
}
