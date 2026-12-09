import { create } from 'zustand';
import type { BusinessProfile } from '../../../../entities';
import type { WorkshopData } from './types';

export type RemoteStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface RemoteState extends WorkshopData {
  status: RemoteStatus;
  error: string | null;
}

/** Perfil mientras el servidor aún no tiene uno guardado. Sin datos de ejemplo. */
export const BLANK_BUSINESS: BusinessProfile = {
  businessName: 'Mi negocio',
  tagline: '',
  taxId: '',
  ownerName: '',
  phone: '',
  whatsapp: '',
  email: '',
  address: '',
  city: '',
  currencySymbol: '$',
  currencyCode: 'COP',
  defaultTaxRate: 0,
  taxName: 'IVA',
  invoicePrefix: 'FACT',
  nextInvoiceNumber: 1,
  invoiceFooterMessage: '',
};

export const EMPTY_REMOTE_STATE: RemoteState = {
  status: 'idle',
  error: null,
  business: BLANK_BUSINESS,
  ingredients: [],
  products: [],
  batches: [],
  sales: [],
  invoices: [],
  wastes: [],
};

/**
 * Caché de pantalla del modo servidor. NO se persiste en localStorage:
 * la fuente de verdad es la base de datos, no el navegador.
 */
export const useRemoteStore = create<RemoteState>()(() => ({ ...EMPTY_REMOTE_STATE }));

export function resetRemoteStore(): void {
  useRemoteStore.setState({ ...EMPTY_REMOTE_STATE });
}
