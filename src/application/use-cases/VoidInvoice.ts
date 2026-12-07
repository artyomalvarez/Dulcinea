import { Id, Invoice, DomainError } from '../../domain/model';
import { Result, Ok, Err } from '../../domain/Result';
import { InvoiceRepository } from '../ports/out';
import { NotFoundError } from '../../domain/errors';

export interface VoidInvoiceInput {
  readonly invoiceId: Id;
}

export interface VoidInvoiceOutput {
  readonly invoice: Invoice;
}

/**
 * Anula una factura (cambia su estado a 'Anulada'). El número no se reutiliza.
 */
export class VoidInvoice {
  constructor(private readonly invoiceRepository: InvoiceRepository) {}

  async execute(input: VoidInvoiceInput): Promise<Result<VoidInvoiceOutput, DomainError>> {
    const invoice = await this.invoiceRepository.getById(input.invoiceId);
    if (!invoice) return Err(new NotFoundError('Factura', input.invoiceId));

    await this.invoiceRepository.save({
      ...invoice,
      status: 'Anulada',
    });
    return Ok({ invoice: { ...invoice, status: 'Anulada' } });
  }
}
