import { InvoiceRepository } from '../../../application/ports/out/InvoiceRepository';
import { Invoice, Id } from '../../../domain/model';
import { InMemoryRepository } from './repository';

export class InMemoryInvoiceRepository
  extends InMemoryRepository<Invoice>
  implements InvoiceRepository
{}
