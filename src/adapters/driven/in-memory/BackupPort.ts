import { BackupPort } from '../../../application/ports/out/BackupPort';

export class InMemoryBackupPort implements BackupPort {
  async exportBackup(): Promise<string> {
    return JSON.stringify({ version: '1.0', exportedAt: new Date().toISOString() });
  }
  async importBackup(_json: string): Promise<boolean> {
    return true;
  }
}
