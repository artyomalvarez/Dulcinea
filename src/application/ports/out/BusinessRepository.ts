import { BusinessProfile } from '../../../domain/model';

export interface BusinessRepository {
  getProfile(): Promise<BusinessProfile | null>;
  save(profile: BusinessProfile): Promise<void>;
}
