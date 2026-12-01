import { ProductRepository } from '../../../application/ports/out/ProductRepository';
import { Product, Id } from '../../../domain/model';
import { InMemoryRepository } from './repository';

export class InMemoryProductRepository
  extends InMemoryRepository<Product>
  implements ProductRepository
{}
