import { IdGenerator } from '../../../application/ports/out/IdGenerator';
import { Id } from '../../../domain/model';

export class LocalStorageIdGenerator implements IdGenerator {
  generate(): Id {
    return crypto.randomUUID();
  }
}
