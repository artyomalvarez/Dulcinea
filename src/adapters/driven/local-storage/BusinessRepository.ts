import { BusinessRepository } from '../../../application/ports/out/BusinessRepository';
import { BusinessProfile } from '../../../domain/model';
import { LocalStorageRepository } from './repository';
import { KEYS } from './keys';

export class LocalStorageBusinessRepository
  extends LocalStorageRepository<BusinessProfile>
  implements BusinessRepository
{
  constructor() {
    super(KEYS.BUSINESS);
  }

  async getProfile(): Promise<BusinessProfile | null> {
    const all = await this.getAll();
    return all[0] ?? null;
  }
}
