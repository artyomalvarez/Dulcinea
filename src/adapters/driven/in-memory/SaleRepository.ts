import { SaleRepository } from '../../../application/ports/out/SaleRepository';
import { Sale, Id } from '../../../domain/model';
import { InMemoryRepository } from './repository';

export class InMemorySaleRepository
  extends InMemoryRepository<Sale>
  implements SaleRepository
{}
