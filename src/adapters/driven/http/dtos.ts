export interface SaleItemDto {
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
  unitPrice: number;
  totalPrice: number;
  unitProfit: number;
}

export interface SaleDto {
  id: string;
  saleNumber: string;
  date: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  items: SaleItemDto[];
  subtotal: number;
  taxRatePercent: number;
  taxAmount: number;
  totalAmount: number;
  totalCost: number;
  netProfit: number;
  paymentMethod: string;
  paymentStatus: string;
  notes?: string;
  invoiceId?: string;
  allocations?: Array<{ batchId: string; units: number; unitPrice: number }>;
}
