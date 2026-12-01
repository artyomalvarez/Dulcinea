import { WasteRepository } from '../../../application/ports/out/WasteRepository';
import { WasteRecord } from '../../../domain/model';
import { LocalStorageRepository } from './repository';
import { KEYS } from './keys';

export class LocalStorageWasteRepository
  extends LocalStorageRepository<WasteRecord>
  implements WasteRepository
{
  constructor() {
    super(KEYS.WASTES);
  }
}
