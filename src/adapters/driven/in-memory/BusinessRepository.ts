import { BusinessRepository } from '../../../application/ports/out/BusinessRepository';
import { BusinessProfile } from '../../../domain/model';
import { InMemoryRepository } from './repository';

export class InMemoryBusinessRepository
  extends InMemoryRepository<BusinessProfile>
  implements BusinessRepository
{
  async getProfile(): Promise<BusinessProfile | null> {
    const all = await this.getAll();
    return all[0] ?? null;
  }
}
