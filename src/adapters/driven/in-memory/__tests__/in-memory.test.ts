import { describe, it, expect, beforeEach } from 'vitest';
import { createInMemoryAdapters, createId } from '../index';
import {
  BusinessProfile,
  Ingredient,
  Product,
  ProductionBatch,
} from '../../../../domain/model';

describe('adaptadores in-memory', () => {
  let adapters: ReturnType<typeof createInMemoryAdapters>;

  beforeEach(() => {
    adapters = createInMemoryAdapters();
  });

  it('crea, lee, actualiza y elimina un ingrediente', async () => {
    const ing: Ingredient = {
      id: createId('ing-1'),
      name: 'Harina',
      category: 'Harinas y Polvos',
      purchasePackageQuantity: 1000,
      purchasePackageUnit: 'g',
      purchaseCost: 26,
      currentStock: 10,
    };
    await adapters.ingredients.save(ing);
    const found = await adapters.ingredients.getById(createId('ing-1'));
    expect(found?.name).toBe('Harina');
    const all = await adapters.ingredients.getAll();
    expect(all.length).toBe(1);

    await adapters.ingredients.delete(createId('ing-1'));
    expect((await adapters.ingredients.getAll()).length).toBe(0);
  });

  it('el UnitOfWork revierte todo si la función falla a mitad (atomicidad)', async () => {
    const ing: Ingredient = {
      id: createId('ing-1'),
      name: 'Harina',
      category: 'Harinas y Polvos',
      purchasePackageQuantity: 1000,
      purchasePackageUnit: 'g',
      purchaseCost: 26,
      currentStock: 10,
    };
    await adapters.ingredients.save(ing);

    try {
      await adapters.unitOfWork.run(async () => {
        await adapters.ingredients.save({
          ...ing,
          currentStock: 5,
        });
        await adapters.ledger.append({
          id: createId('m-1'),
          type: 'exit_batch',
          date: '2026-12-01',
          ingredientId: createId('ing-1'),
          quantity: 5,
          unit: 'g',
        });
        throw new Error('boom');
      });
    } catch {
      // esperado
    }

    const after = await adapters.ingredients.getById(createId('ing-1'));
    expect(after?.currentStock).toBe(10); // se revirtió a 10
    const movements = await adapters.ledger.getMovements();
    expect(movements.length).toBe(0); // ledger también revirtió
  });

  it('el ledger calcula el saldo (entradas - salidas)', async () => {
    const ingId = createId('ing-1');
    await adapters.ledger.append({
      id: createId('m-1'),
      type: 'entry',
      date: '2026-12-01',
      ingredientId: ingId,
      quantity: 10,
      unit: 'g',
    });
    await adapters.ledger.append({
      id: createId('m-2'),
      type: 'exit_batch',
      date: '2026-12-01',
      ingredientId: ingId,
      quantity: 3,
      unit: 'g',
    });
    const balance = await adapters.ledger.getBalance(ingId);
    expect(balance?.quantity).toBe(7);
  });

  it('el generador de números incrementa de forma secuencial por prefijo', async () => {
    const n1 = await adapters.numbers.nextNumber('LOTE');
    const n2 = await adapters.numbers.nextNumber('LOTE');
    const n3 = await adapters.numbers.nextNumber('VTA');
    expect(n1).toBe(1);
    expect(n2).toBe(2);
    expect(n3).toBe(1); // prefijo independiente
  });

  it('el generador de ids produce valores únicos', async () => {
    const a = adapters.idGenerator.generate();
    const b = adapters.idGenerator.generate();
    expect(a).not.toBe(b);
  });

  it('guardar y leer el perfil del negocio (singleton)', async () => {
    const profile: BusinessProfile = {
      id: createId('biz-1'),
      businessName: 'Dulcinea',
      tagline: 'taller',
      taxId: 'NIT 1',
      ownerName: 'Mariana',
      phone: '1',
      whatsapp: '1',
      email: 'a@b.com',
      address: 'dir',
      city: 'Bogotá',
      currencySymbol: '$',
      currencyCode: 'COP',
      defaultTaxRate: 19,
      taxName: 'IVA',
      invoicePrefix: 'FACT',
      nextInvoiceNumber: 1,
      invoiceFooterMessage: 'gracias',
    };
    await adapters.business.save(profile);
    const got = await adapters.business.getProfile();
    expect(got?.businessName).toBe('Dulcinea');
  });
});
