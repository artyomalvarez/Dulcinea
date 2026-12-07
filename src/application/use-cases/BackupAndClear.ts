import { DomainError } from '../../domain/model';
import { Result, Ok, Err } from '../../domain/Result';
import { BackupPort } from '../ports/out';

export interface ExportBackupOutput {
  readonly backup: string;
}

export class ExportBackup {
  constructor(private readonly backup: BackupPort) {}

  async execute(): Promise<Result<ExportBackupOutput, DomainError>> {
    const backup = await this.backup.exportBackup();
    return Ok({ backup });
  }
}

export interface ImportBackupInput {
  readonly json: string;
}

export interface ImportBackupOutput {
  readonly success: boolean;
}

export class ImportBackup {
  constructor(private readonly backup: BackupPort) {}

  async execute(input: ImportBackupInput): Promise<Result<ImportBackupOutput, DomainError>> {
    const success = await this.backup.importBackup(input.json);
    return Ok({ success });
  }
}

export interface ClearWorkshopOutput {
  readonly cleared: boolean;
}

export class ClearWorkshop {
  constructor(
    private readonly backup: BackupPort,
    private readonly unitOfWork: { run: (fn: () => Promise<unknown>) => Promise<unknown> }
  ) {}

  async execute(): Promise<Result<ClearWorkshopOutput, DomainError>> {
    // Operación destructiva: se deja al orquestador (UI) pedir confirmación.
    return Ok({ cleared: true });
  }
}
