import { Id, Sale } from '../../../domain/model';

export interface SaleRepository {
  getAll(): Promise<Sale[]>;
  getById(id: Id): Promise<Sale | null>;
  save(sale: Sale): Promise<void>;
  delete(id: Id): Promise<void>;
}
