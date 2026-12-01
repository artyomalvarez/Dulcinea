import { Sale, SaleLine, SaleAllocation } from '../../../domain/model';
import { SaleDto, SaleItemDto } from './dtos';

export function toDtoSale(sale: Sale): SaleDto {
  return {
    id: sale.id,
    saleNumber: sale.saleNumber,
    date: sale.date,
    customerName: sale.customerName,
    customerPhone: sale.customerPhone,
    customerEmail: sale.customerEmail,
    items: sale.items.map((it: SaleItemDto) => ({
      productId: it.productId,
      productName: it.productName,
      quantity: it.quantity,
      unitCost: it.unitCost,
      unitPrice: it.unitPrice,
      totalPrice: it.totalPrice,
      unitProfit: it.unitProfit,
    })),
    subtotal: sale.subtotal,
    taxRatePercent: sale.taxRatePercent,
    taxAmount: sale.taxAmount,
    totalAmount: sale.totalAmount,
    totalCost: sale.totalCost,
    netProfit: sale.netProfit,
    paymentMethod: sale.paymentMethod,
    paymentStatus: sale.paymentStatus,
    notes: sale.notes,
    invoiceId: sale.invoiceId,
    allocations: sale.allocations.map((a) => ({
      batchId: a.batchId,
      units: a.units,
      unitPrice: a.unitPrice,
    })),
  };
}

export function toDomainSale(dto: SaleDto): Sale {
  const lines: SaleLine[] = dto.items.map((it) => ({
    productId: it.productId,
    productName: it.productName,
    quantity: it.quantity,
    unitCost: it.unitCost,
    unitPrice: it.unitPrice,
    totalPrice: it.totalPrice,
    unitProfit: it.unitProfit,
  }));
  const allocations: SaleAllocation[] = (dto.allocations ?? []).map((a: { batchId: string; units: number; unitPrice: number }) => ({
    batchId: a.batchId,
    units: a.units,
    unitPrice: a.unitPrice,
  }));
  return {
    id: dto.id,
    saleNumber: dto.saleNumber,
    date: dto.date,
    customerName: dto.customerName,
    customerPhone: dto.customerPhone,
    customerEmail: dto.customerEmail,
    items: lines,
    subtotal: dto.subtotal,
    taxRatePercent: dto.taxRatePercent,
    taxAmount: dto.taxAmount,
    totalAmount: dto.totalAmount,
    totalCost: dto.totalCost,
    netProfit: dto.netProfit,
    paymentMethod: dto.paymentMethod as any,
    paymentStatus: dto.paymentStatus as any,
    notes: dto.notes,
    invoiceId: dto.invoiceId,
    allocations,
  };
}
