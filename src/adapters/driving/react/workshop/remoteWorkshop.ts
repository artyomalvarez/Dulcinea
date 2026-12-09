import { DomainError } from '../../../../domain/errors';
import type { Currency } from '../../../../domain/model';
import { normalizeCategoryName } from '../../../../domain/services/StockService';
import type { LocalStorageAdapters } from '../../../driven/local-storage';
import type { HttpClient } from '../../../driven/http/HttpClient';
import { BLANK_BUSINESS, type RemoteState } from './remoteStore';
import { describeError, isStaleStateError } from './describeError';
import type { WorkshopActions, WorkshopData } from './types';

export type CollectionKey = keyof WorkshopData;

const ALL_KEYS: CollectionKey[] = [
  'business',
  'ingredients',
  'products',
  'batches',
  'sales',
  'invoices',
  'wastes',
];

export interface RemoteStoreApi {
  getState(): RemoteState;
  setState(partial: Partial<RemoteState>): void;
}

export interface RemoteWorkshopDeps {
  adapters: LocalStorageAdapters;
  http: HttpClient;
  store: RemoteStoreApi;
}

export interface RemoteWorkshop {
  load(): Promise<void>;
  refresh(keys?: CollectionKey[]): Promise<void>;
  actions: WorkshopActions;
}

/**
 * Modo servidor. La API es la AUTORIDAD de las reglas de negocio (FIFO de
 * ventas, descuento de ingredientes, ledger, idempotencia). Por eso aquí NO se
 * reejecutan los casos de uso del cliente: se envía la orden al servidor y se
 * vuelve a leer el estado resultante.
 *
 * (Reejecutarlos duplicaría lotes: HttpBatchRepository.save hace POST de un
 * lote nuevo, no un UPDATE.)
 */
export function createRemoteWorkshop({ adapters, http, store }: RemoteWorkshopDeps): RemoteWorkshop {
  const fetchers: { [K in CollectionKey]: () => Promise<Pick<WorkshopData, K>> } = {
    business: async () => ({ business: (await adapters.business.getProfile()) ?? BLANK_BUSINESS }),
    ingredients: async () => ({ ingredients: await adapters.ingredients.getAll() }),
    products: async () => ({ products: await adapters.products.getAll() }),
    batches: async () => ({ batches: await adapters.batches.getAll() }),
    sales: async () => ({ sales: await adapters.sales.getAll() }),
    invoices: async () => ({ invoices: await adapters.invoices.getAll() }),
    wastes: async () => ({ wastes: await adapters.wastes.getAll() }),
  };

  async function refresh(keys: CollectionKey[] = ALL_KEYS): Promise<void> {
    const parts = await Promise.all(keys.map((k) => fetchers[k]()));
    store.setState(Object.assign({}, ...parts) as Partial<RemoteState>);
  }

  async function load(): Promise<void> {
    store.setState({ status: 'loading', error: null });
    try {
      await refresh(ALL_KEYS);
      store.setState({ status: 'ready' });
    } catch (error) {
      store.setState({ status: 'error', error: describeError(error) });
    }
  }

  /**
   * Ejecuta la orden. Si falla porque lo que la pantalla mostraba quedó viejo
   * (sin stock, conflicto…), recarga todo y relanza el error para avisar.
   * Si la orden funciona, relee solo lo que cambió; si esa lectura falla no se
   * reporta error: la orden SÍ se hizo.
   */
  async function mutate(run: () => Promise<unknown>, keys: CollectionKey[]): Promise<void> {
    try {
      await run();
    } catch (error) {
      if (isStaleStateError(error)) await refresh(ALL_KEYS).catch(() => undefined);
      throw error;
    }
    await refresh(keys).catch(() => undefined);
  }

  const actions: WorkshopActions = {
    saveProduct: (product) => mutate(() => adapters.products.save(product), ['products']),
    deleteProduct: (id) => mutate(() => adapters.products.delete(id), ['products']),

    // La UI aún acepta categorías antiguas; se normalizan en la frontera con la API.
    saveIngredient: (ingredient) =>
      mutate(
        () =>
          adapters.ingredients.save({
            ...ingredient,
            category: normalizeCategoryName(ingredient.category),
            currentStock: ingredient.currentStock ?? 0,
          }),
        ['ingredients']
      ),
    deleteIngredient: (id) => mutate(() => adapters.ingredients.delete(id), ['ingredients']),

    updateIngredientStock: (id, newStock) =>
      mutate(async () => {
        const current = store.getState().ingredients.find((i) => i.id === id);
        if (!current) throw new DomainError('NOT_FOUND', 'Ingrediente no encontrado.');
        const delta = Math.round((newStock - (current.currentStock ?? 0)) * 10000) / 10000;
        if (delta === 0) return;
        await http.post(`/api/v1/ingredients/${encodeURIComponent(id)}/adjust-stock`, {
          deltaQuantity: delta,
          notes: 'Ajuste manual desde Inventario',
        });
      }, ['ingredients']),

    saveBatch: (batch) => mutate(() => adapters.batches.save(batch), ['batches', 'ingredients']),
    deleteBatch: (id) => mutate(() => adapters.batches.delete(id), ['batches', 'ingredients']),

    // El servidor calcula totales, número de venta y reparte las unidades por lote (FIFO).
    saveSale: (sale) => mutate(() => adapters.sales.save({ ...sale, allocations: [] }), ['sales', 'batches']),
    deleteSale: (id) => mutate(() => adapters.sales.delete(id), ['sales', 'batches']),

    saveInvoice: (invoice) => mutate(() => adapters.invoices.save(invoice), ['invoices', 'sales']),
    deleteInvoice: (id) =>
      mutate(async () => {
        const invoice = store.getState().invoices.find((i) => i.id === id);
        if (!invoice) throw new DomainError('NOT_FOUND', 'Factura no encontrada.');
        if (invoice.status !== 'Anulada') {
          await adapters.invoices.save({ ...invoice, status: 'Anulada' });
        }
      }, ['invoices']),
    updateInvoiceStatus: (id, status) =>
      mutate(async () => {
        const invoice = store.getState().invoices.find((i) => i.id === id);
        if (!invoice) throw new DomainError('NOT_FOUND', 'Factura no encontrada.');
        if (invoice.status === status) return;
        if (status !== 'Pagada' && status !== 'Anulada') {
          throw new DomainError('UNSUPPORTED', 'Una factura solo puede marcarse como pagada o anulada.');
        }
        await adapters.invoices.save({ ...invoice, status });
      }, ['invoices']),

    saveWaste: (waste) => mutate(() => adapters.wastes.save(waste), ['wastes', 'ingredients']),
    deleteWaste: (id) => mutate(() => adapters.wastes.delete(id), ['wastes', 'ingredients']),

    saveBusiness: (profile) =>
      mutate(
        () =>
          adapters.business.save({
            ...profile,
            id: 'business',
            currencyCode: profile.currencyCode as Currency,
          }),
        ['business']
      ),

    exportBackup: () => adapters.backup.exportBackup(),
    importBackup: async (json) => {
      const ok = await adapters.backup.importBackup(json);
      if (ok) await refresh(ALL_KEYS).catch(() => undefined);
      return ok;
    },

    resetToDefaults: () =>
      Promise.reject(new DomainError('UNSUPPORTED', 'Restablecer ejemplos solo existe en el modo de prueba.')),
    clearAllData: () =>
      Promise.reject(new DomainError('UNSUPPORTED', 'Borrar todo desde aquí no está disponible con la cuenta en línea.')),
  };

  return { load, refresh, actions };
}
