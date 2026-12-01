import { Id } from './Id';

export interface InvoiceItem {
  readonly id: Id;
  readonly description: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly amount: number;
}

export type InvoiceStatus = 'Emitida' | 'Pagada' | 'Anulada';

export interface Invoice {
  readonly id: Id;
  readonly invoiceNumber: string; // ej. FACT-2026-001
  readonly issueDate: string; // YYYY-MM-DD
  readonly dueDate: string; // YYYY-MM-DD
  readonly businessName: string;
  readonly businessTaxId: string; // RFC / NIT / RUT / CUIT
  readonly businessAddress: string;
  readonly businessPhone: string;
  readonly businessEmail: string;
  readonly customerName: string;
  readonly customerTaxId?: string;
  readonly customerAddress?: string;
  readonly customerPhone?: string;
  readonly customerEmail?: string;
  readonly items: InvoiceItem[];
  readonly subtotal: number;
  readonly taxRatePercent: number;
  readonly taxAmount: number;
  readonly total: number;
  readonly paymentMethod: string;
  readonly status: InvoiceStatus;
  readonly notes?: string;
  readonly saleId?: Id;
}
