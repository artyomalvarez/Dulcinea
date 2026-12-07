import { ProductRepository } from '../../../application/ports/out/ProductRepository';
import { Product } from '../../../domain/model';
import { LocalStorageRepository } from './repository';
import { KEYS } from './keys';

export class LocalStorageProductRepository
  extends LocalStorageRepository<Product>
  implements ProductRepository
{
  constructor() {
    super(KEYS.PRODUCTS);
  }
}
