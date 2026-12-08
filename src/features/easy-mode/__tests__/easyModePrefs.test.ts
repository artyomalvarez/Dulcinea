import { describe, it, expect } from 'vitest';
import type { Product, Sale } from '../../../entities';
import {
  clearOwnerPin,
  computeTopSellingProducts,
  isValidPinFormat,
  readEasyModeEnabled,
  readOwnerPinHash,
  verifyPin,
  writeEasyModeEnabled,
  writeOwnerPin,
} from '../easyModePrefs';

function makeMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

describe('preferencias y PIN de Modo Fácil', () => {
  it('valida PIN de 4 a 6 dígitos numéricos', () => {
    expect(isValidPinFormat('123')).toBe(false);
    expect(isValidPinFormat('abcd')).toBe(false);
    expect(isValidPinFormat('1234567')).toBe(false);
    expect(isValidPinFormat('2580')).toBe(true);
    expect(isValidPinFormat('123456')).toBe(true);
  });

  it('guarda hash del PIN, verifica y permite borrarlo', () => {
    const storage = makeMemoryStorage();
    expect(readOwnerPinHash(storage)).toBeNull();
    expect(verifyPin('anything', null)).toBe(true);

    const hash = writeOwnerPin('2468', storage);
    expect(hash).not.toBe('2468');
    expect(verifyPin('2468', hash)).toBe(true);
    expect(verifyPin('0000', hash)).toBe(false);

    clearOwnerPin(storage);
    expect(readOwnerPinHash(storage)).toBeNull();
  });

  it('persiste activación de Modo Fácil', () => {
    const storage = makeMemoryStorage();
    expect(readEasyModeEnabled(storage)).toBe(false);
    writeEasyModeEnabled(true, storage);
    expect(readEasyModeEnabled(storage)).toBe(true);
  });

  it('ordena los productos más vendidos para "Lo que más vendo"', () => {
    const products = [
      { id: 'p1', name: 'Galletas' },
      { id: 'p2', name: 'Brownies' },
      { id: 'p3', name: 'Tres Leches' },
    ] as unknown as Product[];

    const sales = [
      { id: 's1', items: [{ productId: 'p2', quantity: 8 }, { productId: 'p1', quantity: 2 }] },
      { id: 's2', items: [{ productId: 'p3', quantity: 5 }] },
    ] as unknown as Sale[];

    expect(computeTopSellingProducts(products, sales, 2).map((p) => p.id)).toEqual(['p2', 'p3']);
  });
});
