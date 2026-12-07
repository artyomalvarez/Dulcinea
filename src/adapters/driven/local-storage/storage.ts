import { KEYS, ENTITY_KEYS, STORE_V1_KEY } from './keys';

let migrated = false;

/** Lee un valor JSON de localStorage con fallback seguro. */
export function getJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Escribe un valor como JSON en localStorage. */
export function setJSON(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

/** Elimina una clave de localStorage. */
export function removeItem(key: string): void {
  localStorage.removeItem(key);
}

/**
 * Migra una sola vez los datos del store de Zustand
 * (`dulcinea_app_store_v1`) a las claves `dulcecosto_*` si estas últimas
 * están vacías. Nunca borra `dulcinea_app_store_v1` (ADR-006).
 */
export function migrateFromStoreV1IfNeeded(): void {
  if (migrated) return;
  migrated = true;
  if (ENTITY_KEYS.some((k) => localStorage.getItem(k))) return; // ya hay datos legado
  try {
    const raw = localStorage.getItem(STORE_V1_KEY);
    if (!raw) return;
    const store: unknown = JSON.parse(raw);
    if (!store || typeof store !== 'object') return;
    const s = store as Record<string, unknown>;
    const map: Record<string, string> = {
      business: KEYS.BUSINESS,
      ingredients: KEYS.INGREDIENTS,
      products: KEYS.PRODUCTS,
      batches: KEYS.BATCHES,
      sales: KEYS.SALES,
      invoices: KEYS.INVOICES,
      wastes: KEYS.WASTES,
    };
    for (const [field, key] of Object.entries(map)) {
      if (s[field]) setJSON(key, s[field]);
    }
  } catch {
    // Migración no crítica: se ignora y se empieza vacío.
  }
}

export function snapshotLocalStorage(keys: readonly string[]): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const k of keys) out[k] = localStorage.getItem(k);
  return out;
}

export function restoreLocalStorage(snapshot: Record<string, string | null>): void {
  for (const [k, v] of Object.entries(snapshot)) {
    if (v === null) removeItem(k);
    else setJSON(k, v);
  }
}
