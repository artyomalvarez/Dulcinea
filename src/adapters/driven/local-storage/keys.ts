/**
 * Claves de localStorage reutilizadas del adaptador original
 * (`dulcecosto_*`), más ledger, contadores de numeración y la clave legacy
 * del store de Zustand (`dulcinea_app_store_v1`) usada solo para migración.
 */
export const KEYS = {
  INGREDIENTS: 'dulcecosto_ingredients_v3',
  PRODUCTS: 'dulcecosto_products_v1',
  BATCHES: 'dulcecosto_batches_v2',
  SALES: 'dulcecosto_sales_v2',
  INVOICES: 'dulcecosto_invoices_v1',
  BUSINESS: 'dulcecosto_business_v1',
  WASTES: 'dulcecosto_wastes_v1',
  LEDGER: 'dulcecosto_ledger_v1',
  NUMBERS: 'dulcecosto_numbers_v1',
} as const;

export const ENTITY_KEYS: readonly string[] = [
  KEYS.INGREDIENTS,
  KEYS.PRODUCTS,
  KEYS.BATCHES,
  KEYS.SALES,
  KEYS.INVOICES,
  KEYS.BUSINESS,
  KEYS.WASTES,
];

export const STORE_V1_KEY = 'dulcinea_app_store_v1';
