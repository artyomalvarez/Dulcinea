import { BackupPort } from '../../../application/ports/out/BackupPort';
import { KEYS, ENTITY_KEYS, STORE_V1_KEY } from './keys';
import { getJSON, setJSON } from './storage';

export class LocalStorageBackupPort implements BackupPort {
  async exportBackup(): Promise<string> {
    const backup: Record<string, unknown> = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
    };
    for (const key of ENTITY_KEYS) {
      backup[key] = getJSON(key, null);
    }
    return JSON.stringify(backup, null, 2);
  }

  async importBackup(_json: string): Promise<boolean> {
    try {
      const raw = JSON.parse(_json);
      if (!raw || typeof raw !== 'object') return false;
      for (const key of ENTITY_KEYS) {
        if (raw[key] !== undefined) setJSON(key, raw[key]);
      }
      return true;
    } catch {
      return false;
    }
  }
}
