import { Id } from './Id';
import { Currency } from './Money';

export interface BusinessProfile {
  readonly id?: Id;
  readonly businessName: string;
  readonly tagline: string;
  readonly taxId: string; // RFC / RUT / NIT
  readonly ownerName: string;
  readonly phone: string;
  readonly whatsapp: string;
  readonly email: string;
  readonly address: string;
  readonly city: string;
  readonly currencySymbol: string; // '$', 'S/.', '€', 'Q', etc.
  readonly currencyCode: Currency; // 'MXN', 'USD', 'EUR', 'COP', 'PEN', etc.
  readonly defaultTaxRate: number; // 0, 16, 19, 21, etc.
  readonly taxName: string; // 'IVA', 'IGV', 'Impuesto', etc.
  readonly invoicePrefix: string; // 'FACT'
  readonly nextInvoiceNumber: number; // 1
  readonly invoiceFooterMessage: string;
}
