import { IdGenerator } from '../../../application/ports/out/IdGenerator';
import { Id } from '../../../domain/model';

export class UuidGenerator implements IdGenerator {
  generate(): Id {
    if (typeof crypto === 'undefined' || !crypto.randomUUID) {
      throw new Error('El entorno no soporta crypto.randomUUID');
    }
    return crypto.randomUUID();
  }
}
