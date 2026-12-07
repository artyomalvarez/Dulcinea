import { UnitOfWork } from '../../../application/ports/out/UnitOfWork';
import { KEYS, ENTITY_KEYS } from './keys';
import { snapshotLocalStorage, restoreLocalStorage } from './storage';

export class LocalStorageUnitOfWork implements UnitOfWork {
  async run<T>(fn: () => Promise<T>): Promise<T> {
    const allKeys = [...ENTITY_KEYS, KEYS.LEDGER, KEYS.NUMBERS];
    const snap = snapshotLocalStorage(allKeys);
    try {
      return await fn();
    } catch (err) {
      restoreLocalStorage(snap);
      throw err;
    }
  }
}
