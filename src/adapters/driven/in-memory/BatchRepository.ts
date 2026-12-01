import { BatchRepository } from '../../../application/ports/out/BatchRepository';
import { ProductionBatch, Id } from '../../../domain/model';
import { InMemoryRepository } from './repository';

export class InMemoryBatchRepository
  extends InMemoryRepository<ProductionBatch>
  implements BatchRepository
{}
