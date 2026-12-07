import { Id } from './Id';

export type PaymentMethod = 'Efectivo' | 'Transferencia' | 'Tarjeta' | 'Link de Pago' | 'Otro';
export type PaymentStatus = 'Pagado' | 'Anticipo' | 'Pendiente';

export interface SaleLine {
  readonly productId: Id;
  readonly productName: string;
  readonly quantity: number;
  readonly unitCost: number;
  readonly unitPrice: number;
  readonly totalPrice: number; // quantity * unitPrice
  readonly unitProfit: number; // unitPrice - unitCost
}

export interface SaleAllocation {
  /** Lote del que se descontan unidades. */
  readonly batchId: Id;
  /** Unidades descontadas de ese lote. */
  readonly units: number;
  /** Precio unitario al que se vendieron esas unidades. */
  readonly unitPrice: number;
}

export interface Sale {
  readonly id: Id;
  readonly saleNumber: string; // ej. VTA-001
  readonly date: string; // YYYY-MM-DD
  readonly customerName: string;
  readonly customerPhone?: string;
  readonly customerEmail?: string;
  readonly items: SaleLine[];
  readonly subtotal: number;
  readonly taxRatePercent: number; // ej. 16% o 0%
  readonly taxAmount: number;
  readonly totalAmount: number;
  readonly totalCost: number;
  readonly netProfit: number;
  readonly paymentMethod: PaymentMethod;
  readonly paymentStatus: PaymentStatus;
  readonly notes?: string;
  readonly invoiceId?: Id; // factura vinculada si se creó

  /** Asignación venta → lote (guardada para reversión exacta, FIFO). */
  readonly allocations: SaleAllocation[];
}
