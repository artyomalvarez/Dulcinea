export interface BackupPort {
  exportBackup(): Promise<string>;
  importBackup(json: string): Promise<boolean>;
}
