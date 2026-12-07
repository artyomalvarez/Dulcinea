import { InvoiceRepository } from '../../../application/ports/out/InvoiceRepository';
import { Invoice } from '../../../domain/model';
import { LocalStorageRepository } from './repository';
import { KEYS } from './keys';

export class LocalStorageInvoiceRepository
  extends LocalStorageRepository<Invoice>
  implements InvoiceRepository
{
  constructor() {
    super(KEYS.INVOICES);
  }
}
