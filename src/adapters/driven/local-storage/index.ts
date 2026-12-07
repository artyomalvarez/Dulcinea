export { KEYS, STORE_V1_KEY } from './keys';
export { migrateFromStoreV1IfNeeded, getJSON, setJSON } from './storage';
export { LocalStorageRepository } from './repository';
export { LocalStorageIngredientRepository } from './IngredientRepository';
export { LocalStorageProductRepository } from './ProductRepository';
export { LocalStorageBatchRepository } from './BatchRepository';
export { LocalStorageSaleRepository } from './SaleRepository';
export { LocalStorageInvoiceRepository } from './InvoiceRepository';
export { LocalStorageWasteRepository } from './WasteRepository';
export { LocalStorageBusinessRepository } from './BusinessRepository';
export { LocalStorageInventoryLedger } from './InventoryLedger';
export { LocalStorageIdGenerator } from './IdGenerator';
export { LocalStorageClock } from './Clock';
export { LocalStorageDocumentNumberGenerator } from './DocumentNumberGenerator';
export { LocalStorageUnitOfWork } from './UnitOfWork';
export { LocalStorageBackupPort } from './BackupPort';

import {
  LocalStorageIngredientRepository,
} from './IngredientRepository';
import {
  LocalStorageProductRepository,
} from './ProductRepository';
import {
  LocalStorageBatchRepository,
} from './BatchRepository';
import {
  LocalStorageSaleRepository,
} from './SaleRepository';
import {
  LocalStorageInvoiceRepository,
} from './InvoiceRepository';
import {
  LocalStorageWasteRepository,
} from './WasteRepository';
import {
  LocalStorageBusinessRepository,
} from './BusinessRepository';
import {
  LocalStorageInventoryLedger,
} from './InventoryLedger';
import {
  LocalStorageIdGenerator,
} from './IdGenerator';
import {
  LocalStorageClock,
} from './Clock';
import {
  LocalStorageDocumentNumberGenerator,
} from './DocumentNumberGenerator';
import {
  LocalStorageBackupPort,
} from './BackupPort';
import {
  LocalStorageUnitOfWork,
} from './UnitOfWork';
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
import { BusinessProfile } from '../../../domain/model';

export interface LocalStorageAdapters {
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

export function createLocalStorageAdapters(): LocalStorageAdapters {
  const ingredients = new LocalStorageIngredientRepository();
  const products = new LocalStorageProductRepository();
  const batches = new LocalStorageBatchRepository();
  const sales = new LocalStorageSaleRepository();
  const invoices = new LocalStorageInvoiceRepository();
  const wastes = new LocalStorageWasteRepository();
  const businessRepo = new LocalStorageBusinessRepository();
  const ledger = new LocalStorageInventoryLedger();
  const idGenerator = new LocalStorageIdGenerator();
  const clock = new LocalStorageClock();
  const numbers = new LocalStorageDocumentNumberGenerator();
  const backup = new LocalStorageBackupPort();
  const unitOfWork = new LocalStorageUnitOfWork();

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

export type { BusinessProfile };
