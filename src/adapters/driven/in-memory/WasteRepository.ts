import { WasteRepository } from '../../../application/ports/out/WasteRepository';
import { WasteRecord, Id } from '../../../domain/model';
import { InMemoryRepository } from './repository';

export class InMemoryWasteRepository
  extends InMemoryRepository<WasteRecord>
  implements WasteRepository
{}
