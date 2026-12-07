import { Id, Invoice } from '../../../domain/model';

export interface InvoiceRepository {
  getAll(): Promise<Invoice[]>;
  getById(id: Id): Promise<Invoice | null>;
  save(invoice: Invoice): Promise<void>;
  delete(id: Id): Promise<void>;
}
