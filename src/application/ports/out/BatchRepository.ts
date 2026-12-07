import { Id, ProductionBatch } from '../../../domain/model';

export interface BatchRepository {
  getAll(): Promise<ProductionBatch[]>;
  getById(id: Id): Promise<ProductionBatch | null>;
  save(batch: ProductionBatch): Promise<void>;
  delete(id: Id): Promise<void>;
}
