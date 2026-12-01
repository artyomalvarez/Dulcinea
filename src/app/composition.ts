/**
 * Único lugar que conoce las implementaciones concretas (regla 4).
 *
 * Lee VITE_DATA_SOURCE ('local' | 'http') y devuelve los adaptadores driven.
 * Los casos de uso se construyen sobre esos adaptadores. Cambiar la fuente de
 * datos solo toca este archivo; ni componentes ni casos de uso se modifican.
 */
import { createLocalStorageAdapters, LocalStorageAdapters } from '../adapters/driven/local-storage';
import { BusinessRuleError } from '../domain/errors';
import {
  RegisterProductionBatch,
  CancelBatch,
  RegisterSale,
  CancelSale,
  RegisterWaste,
  DeleteWaste,
  IssueInvoice,
  VoidInvoice,
  AdjustIngredientStock,
  ExportBackup,
  ImportBackup,
  ClearWorkshop,
} from '../application/use-cases';

export type DataSource = 'local' | 'http';

export interface AppUseCases {
  registerProductionBatch: RegisterProductionBatch;
  cancelBatch: CancelBatch;
  registerSale: RegisterSale;
  cancelSale: CancelSale;
  registerWaste: RegisterWaste;
  deleteWaste: DeleteWaste;
  issueInvoice: IssueInvoice;
  voidInvoice: VoidInvoice;
  adjustIngredientStock: AdjustIngredientStock;
  exportBackup: ExportBackup;
  importBackup: ImportBackup;
  clearWorkshop: ClearWorkshop;
}

function createHttpAdapters(): LocalStorageAdapters {
  throw new BusinessRuleError(
    'HTTP_ADAPTER_NOT_IMPLEMENTED',
    'El adaptador HTTP (VITE_DATA_SOURCE=http) aún no está implementado (fase 7). ' +
      'Usa VITE_DATA_SOURCE=local o implementa src/adapters/driven/http.'
  );
}

export function createAdapters(source: DataSource = 'local'): LocalStorageAdapters {
  if (source === 'http') return createHttpAdapters();
  return createLocalStorageAdapters();
}

let currentAdapters: LocalStorageAdapters | null = null;
let currentUseCases: AppUseCases | null = null;

/** Adaptadores, creados una vez (memoizados). */
export function getAdapters(source?: DataSource): LocalStorageAdapters {
  if (!currentAdapters) {
    const resolved = source ?? ((import.meta.env.VITE_DATA_SOURCE as DataSource | undefined) ?? 'local');
    currentAdapters = createAdapters(resolved);
  }
  return currentAdapters;
}

/** Casos de uso, creados sobre los adaptadores (memoizados). */
export function createUseCases(adapters: LocalStorageAdapters): AppUseCases {
  return {
    registerProductionBatch: new RegisterProductionBatch(
      adapters.products,
      adapters.batches,
      adapters.ingredients,
      adapters.ledger,
      adapters.idGenerator,
      adapters.clock,
      adapters.numbers,
      adapters.unitOfWork
    ),
    cancelBatch: new CancelBatch(
      adapters.batches,
      adapters.ingredients,
      adapters.ledger,
      adapters.idGenerator,
      adapters.clock,
      adapters.unitOfWork
    ),
    registerSale: new RegisterSale(
      adapters.sales,
      adapters.batches,
      adapters.products,
      adapters.ledger,
      adapters.idGenerator,
      adapters.clock,
      adapters.numbers,
      adapters.unitOfWork
    ),
    cancelSale: new CancelSale(
      adapters.sales,
      adapters.batches,
      adapters.ledger,
      adapters.idGenerator,
      adapters.clock,
      adapters.unitOfWork
    ),
    registerWaste: new RegisterWaste(
      adapters.wastes,
      adapters.ingredients,
      adapters.ledger,
      adapters.idGenerator,
      adapters.clock,
      adapters.unitOfWork
    ),
    deleteWaste: new DeleteWaste(
      adapters.wastes,
      adapters.ingredients,
      adapters.ledger,
      adapters.idGenerator,
      adapters.clock,
      adapters.unitOfWork
    ),
    issueInvoice: new IssueInvoice(adapters.invoices, adapters.business, adapters.idGenerator, adapters.clock, adapters.unitOfWork),
    voidInvoice: new VoidInvoice(adapters.invoices),
    adjustIngredientStock: new AdjustIngredientStock(
      adapters.ingredients,
      adapters.ledger,
      adapters.idGenerator,
      adapters.clock,
      adapters.unitOfWork
    ),
    exportBackup: new ExportBackup(adapters.backup),
    importBackup: new ImportBackup(adapters.backup),
    clearWorkshop: new ClearWorkshop(adapters.backup, adapters.unitOfWork as unknown as { run: (fn: () => Promise<unknown>) => Promise<unknown> }),
  };
}

let useCasesCache: AppUseCases | null = null;
export function getUseCases(source?: DataSource): AppUseCases {
  if (!useCasesCache) {
    useCasesCache = createUseCases(getAdapters(source));
  }
  return useCasesCache;
}

export function resetApp(): void {
  currentAdapters = null;
  useCasesCache = null;
}
