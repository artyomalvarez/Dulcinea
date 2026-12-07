import { BatchRepository } from '../../../application/ports/out/BatchRepository';
import { ProductionBatch } from '../../../domain/model';
import { LocalStorageRepository } from './repository';
import { KEYS } from './keys';

export class LocalStorageBatchRepository
  extends LocalStorageRepository<ProductionBatch>
  implements BatchRepository
{
  constructor() {
    super(KEYS.BATCHES);
  }
}
