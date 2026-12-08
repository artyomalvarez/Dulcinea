import type { Product, Sale } from '../../entities';

const EASY_MODE_KEY = 'dulcinea_easy_mode_v1';
const OWNER_PIN_KEY = 'dulcinea_owner_pin_hash_v1';

function defaultStorage(): Storage | null {
  return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{4,6}$/.test(pin.trim());
}

/** Hash determinístico sin depender de SubtleCrypto en contextos HTTP locales sin TLS. */
export function hashPin(pin: string): string {
  const normalized = `dulcinea-pin:${pin.trim()}`;
  let h1 = 0x811c9dc5;
  let h2 = 0xdeadbeef;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ ch, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function verifyPin(pin: string, storedHash: string | null): boolean {
  if (!storedHash) return true;
  if (!isValidPinFormat(pin)) return false;
  return hashPin(pin) === storedHash;
}

export function readEasyModeEnabled(
  storage: Pick<Storage, 'getItem'> | null = defaultStorage()
): boolean {
  try {
    return storage?.getItem(EASY_MODE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function writeEasyModeEnabled(
  enabled: boolean,
  storage: Pick<Storage, 'setItem'> | null = defaultStorage()
): void {
  try {
    storage?.setItem(EASY_MODE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Almacenamiento restringido
  }
}

export function readOwnerPinHash(
  storage: Pick<Storage, 'getItem'> | null = defaultStorage()
): string | null {
  try {
    const val = storage?.getItem(OWNER_PIN_KEY);
    return val && val.length > 0 ? val : null;
  } catch {
    return null;
  }
}

export function writeOwnerPin(
  pin: string,
  storage: Pick<Storage, 'setItem'> | null = defaultStorage()
): string {
  const hashed = hashPin(pin);
  try {
    storage?.setItem(OWNER_PIN_KEY, hashed);
  } catch {
    // Almacenamiento restringido
  }
  return hashed;
}

export function clearOwnerPin(
  storage: Pick<Storage, 'removeItem'> | null = defaultStorage()
): void {
  try {
    storage?.removeItem(OWNER_PIN_KEY);
  } catch {
    // Almacenamiento restringido
  }
}

/** Ordena los productos más vendidos (o los primeros disponibles si aún no hay ventas). */
export function computeTopSellingProducts(
  products: Product[],
  sales: Sale[],
  limit = 4
): Product[] {
  if (products.length === 0) return [];
  const counts = new Map<string, number>();
  for (const sale of sales) {
    for (const item of sale.items) {
      counts.set(item.productId, (counts.get(item.productId) ?? 0) + item.quantity);
    }
  }
  return [...products]
    .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0))
    .slice(0, limit);
}

/** Lee un texto en español usando Web Speech API si está disponible en el navegador. */
export function speakInSpanish(text: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-CO';
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
