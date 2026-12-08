import { getRemoteServices } from '../../../../app/composition';
import { createRemoteWorkshop, type RemoteWorkshop } from './remoteWorkshop';
import { useRemoteStore } from './remoteStore';
import type { Workshop } from './types';

let instance: RemoteWorkshop | null = null;

/** Instancia única del modo servidor (se crea la primera vez que se usa). */
export function getRemoteWorkshop(): RemoteWorkshop {
  if (!instance) {
    const { adapters, http } = getRemoteServices();
    instance = createRemoteWorkshop({ adapters, http, store: useRemoteStore });
  }
  return instance;
}

export function useRemoteWorkshop(): Workshop {
  const state = useRemoteStore();
  const { actions } = getRemoteWorkshop();
  return {
    mode: 'remote',
    canResetData: false,
    deleteInvoiceMeansVoid: true,
    business: state.business,
    ingredients: state.ingredients,
    products: state.products,
    batches: state.batches,
    sales: state.sales,
    invoices: state.invoices,
    wastes: state.wastes,
    ...actions,
  };
}
