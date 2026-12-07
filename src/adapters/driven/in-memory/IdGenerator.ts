import { IdGenerator } from '../../../application/ports/out/IdGenerator';
import { Id } from '../../../domain/model';

export class InMemoryIdGenerator implements IdGenerator {
  private counter = 0;
  generate(): Id {
    this.counter += 1;
    return `id-${this.counter}`;
  }
}
