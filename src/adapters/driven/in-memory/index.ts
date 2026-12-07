export { InMemoryRepository } from './repository';
export { InMemoryIngredientRepository } from './IngredientRepository';
export { InMemoryProductRepository } from './ProductRepository';
export { InMemoryBatchRepository } from './BatchRepository';
export { InMemorySaleRepository } from './SaleRepository';
export { InMemoryInvoiceRepository } from './InvoiceRepository';
export { InMemoryWasteRepository } from './WasteRepository';
export { InMemoryBusinessRepository } from './BusinessRepository';
export { InMemoryInventoryLedger } from './InventoryLedger';
export { InMemoryIdGenerator } from './IdGenerator';
export { InMemoryClock } from './Clock';
export { InMemoryDocumentNumberGenerator } from './DocumentNumberGenerator';
export { InMemoryUnitOfWork } from './UnitOfWork';
export { InMemoryBackupPort } from './BackupPort';
export type { Snapshotable } from './UnitOfWork';

import {
  InMemoryIngredientRepository,
} from './IngredientRepository';
import {
  InMemoryProductRepository,
} from './ProductRepository';
import {
  InMemoryBatchRepository,
} from './BatchRepository';
import {
  InMemorySaleRepository,
} from './SaleRepository';
import {
  InMemoryInvoiceRepository,
} from './InvoiceRepository';
import {
  InMemoryWasteRepository,
} from './WasteRepository';
import {
  InMemoryBusinessRepository,
} from './BusinessRepository';
import {
  InMemoryInventoryLedger,
} from './InventoryLedger';
import {
  InMemoryIdGenerator,
} from './IdGenerator';
import {
  InMemoryClock,
} from './Clock';
import {
  InMemoryDocumentNumberGenerator,
} from './DocumentNumberGenerator';
import {
  InMemoryUnitOfWork,
} from './UnitOfWork';
import {
  InMemoryBackupPort,
} from './BackupPort';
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
import { Id, BusinessProfile } from '../../../domain/model';

export interface InMemoryAdapters {
  ingredients: IngredientRepository;
  products: ProductRepository;
  batches: BatchRepository;
  sales: SaleRepository;
  invoices: InvoiceRepository;
  wastes: WasteRepository;
  business: BusinessRepository;
  ledger: InventoryLedger;
  idGenerator: IdGenerator;
  clock: Clock;
  numbers: DocumentNumberGenerator;
  backup: BackupPort;
  unitOfWork: UnitOfWork;
}

export function createInMemoryAdapters(initialBusiness?: BusinessProfile): InMemoryAdapters {
  const ingredients = new InMemoryIngredientRepository();
  const products = new InMemoryProductRepository();
  const batches = new InMemoryBatchRepository();
  const sales = new InMemorySaleRepository();
  const invoices = new InMemoryInvoiceRepository();
  const wastes = new InMemoryWasteRepository();
  const businessRepo = new InMemoryBusinessRepository();
  const ledger = new InMemoryInventoryLedger();
  const idGenerator = new InMemoryIdGenerator();
  const clock = new InMemoryClock();
  const numbers = new InMemoryDocumentNumberGenerator();
  const backup = new InMemoryBackupPort();
  const unitOfWork = new InMemoryUnitOfWork(
    {
      ingredients,
      products,
      batches,
      sales,
      invoices,
      wastes,
      business: businessRepo,
    },
    ledger,
    numbers
  );

  if (initialBusiness) {
    businessRepo.save(initialBusiness).catch(() => {
      /* sincrónico en la práctica */
    });
  }

  return {
    ingredients,
    products,
    batches,
    sales,
    invoices,
    wastes,
    business: businessRepo,
    ledger,
    idGenerator,
    clock,
    numbers,
    backup,
    unitOfWork,
  };
}

export const createId = (id: string): Id => id as Id;
