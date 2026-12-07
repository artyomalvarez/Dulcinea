import {
  Id,
  Invoice,
  InvoiceItem,
  BusinessProfile,
  DomainError,
} from '../../domain/model';
import { Result, Ok, Err } from '../../domain/Result';
import {
  InvoiceRepository,
  BusinessRepository,
  IdGenerator,
  Clock,
  UnitOfWork,
} from '../ports/out';
import { NotFoundError } from '../../domain/errors';

export interface InvoiceItemInput {
  readonly description: string;
  readonly quantity: number;
  readonly unitPrice: number;
}

export interface IssueInvoiceInput {
  readonly saleId?: Id;
  readonly customerName: string;
  readonly customerTaxId?: string;
  readonly customerAddress?: string;
  readonly customerPhone?: string;
  readonly customerEmail?: string;
  readonly items: InvoiceItemInput[];
  readonly subtotal: number;
  readonly taxRatePercent: number;
  readonly taxAmount: number;
  readonly total: number;
  readonly paymentMethod: string;
  readonly notes?: string;
  readonly idempotencyKey?: string;
}

export interface IssueInvoiceOutput {
  readonly invoice: Invoice;
}

/**
 * Emite una factura con número único y atómico:
 * lee nextInvoiceNumber del perfil, lo incrementa y guarda factura + perfil
 * dentro de UnitOfWork.
 */
export class IssueInvoice {
  private readonly idempotency = new Map<string, IssueInvoiceOutput>();

  constructor(
    private readonly invoiceRepository: InvoiceRepository,
    private readonly businessRepository: BusinessRepository,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
    private readonly uow: UnitOfWork
  ) {}

  async execute(input: IssueInvoiceInput): Promise<Result<IssueInvoiceOutput, DomainError>> {
    if (input.idempotencyKey && this.idempotency.has(input.idempotencyKey)) {
      return Ok(this.idempotency.get(input.idempotencyKey)!);
    }

    return this.uow.run(async () => {
      const business = await this.businessRepository.getProfile();
      if (!business) return Err(new NotFoundError('Perfil del negocio', ''));

      const invoiceNumber = `${business.invoicePrefix}-${business.nextInvoiceNumber}`;
      const id = this.idGenerator.generate();
      const issueDate = this.clock.today().toISODate();
      const dueDate = issueDate; // simplificado: mismo día (ajustable)

      const items: InvoiceItem[] = input.items.map((it, i) => ({
        id: this.idGenerator.generate(),
        description: it.description,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        amount: it.quantity * it.unitPrice,
      }));

      const invoice: Invoice = {
        id,
        invoiceNumber,
        issueDate,
        dueDate,
        businessName: business.businessName,
        businessTaxId: business.taxId,
        businessAddress: business.address,
        businessPhone: business.phone,
        businessEmail: business.email,
        customerName: input.customerName,
        customerTaxId: input.customerTaxId,
        customerAddress: input.customerAddress,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
        items,
        subtotal: input.subtotal,
        taxRatePercent: input.taxRatePercent,
        taxAmount: input.taxAmount,
        total: input.total,
        paymentMethod: input.paymentMethod,
        status: 'Emitida',
        notes: input.notes,
        saleId: input.saleId,
      };

      await this.invoiceRepository.save(invoice);
      await this.businessRepository.save({
        ...business,
        nextInvoiceNumber: business.nextInvoiceNumber + 1,
      });

      const output: IssueInvoiceOutput = { invoice };
      if (input.idempotencyKey) this.idempotency.set(input.idempotencyKey, output);
      return Ok(output);
    });
  }
}
