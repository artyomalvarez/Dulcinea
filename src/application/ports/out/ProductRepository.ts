import { Id, Product } from '../../../domain/model';

export interface ProductRepository {
  getAll(): Promise<Product[]>;
  getById(id: Id): Promise<Product | null>;
  save(product: Product): Promise<void>;
  delete(id: Id): Promise<void>;
}
