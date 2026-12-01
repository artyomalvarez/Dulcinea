import { Id, WasteRecord } from '../../../domain/model';

export interface WasteRepository {
  getAll(): Promise<WasteRecord[]>;
  getById(id: Id): Promise<WasteRecord | null>;
  save(waste: WasteRecord): Promise<void>;
  delete(id: Id): Promise<void>;
}
