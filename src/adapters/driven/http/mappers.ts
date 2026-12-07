import {
  BatchStatus,
  BusinessProfile,
  Currency,
  Ingredient,
  IngredientCategory,
  InventoryMovement,
  Invoice,
  InvoiceStatus,
  MovementType,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductCategory,
  ProductionBatch,
  Sale,
  SaleAllocation,
  SaleLine,
  UnitOfMeasure,
  WasteReason,
  WasteRecord,
  WasteType,
} from '../../../domain/model';
import {
  BusinessProfileDto,
  IngredientDto,
  InventoryMovementDto,
  InvoiceDto,
  ProductDto,
  ProductionBatchDto,
  SaleDto,
  SaleItemDto,
  WasteDto,
} from './dtos';

const BATCH_STATUS_FROM_API: Record<string, BatchStatus> = {
  Completado: 'completado',
  EnProceso: 'en_proceso',
  Agotado: 'agotado',
};

const WASTE_TYPE_FROM_API: Record<string, WasteType> = {
  ProductoDanado: 'producto_danado',
  InsumoVencido: 'insumo_vencido',
  MermaProceso: 'merma_proceso',
};

const WASTE_TYPE_TO_API: Record<WasteType, string> = {
  producto_danado: 'ProductoDanado',
  insumo_vencido: 'InsumoVencido',
  merma_proceso: 'MermaProceso',
};

const WASTE_REASON_FROM_API: Record<string, WasteReason> = {
  Quemado: 'quemado',
  RotoDeforme: 'roto_deforme',
  Caducado: 'caducado',
  DerrameAccidente: 'derrame_accidente',
  ErrorPesaje: 'error_pesaje',
  MermaHorneado: 'merma_horneado',
  Otro: 'otro',
};

const WASTE_REASON_TO_API: Record<WasteReason, string> = {
  quemado: 'Quemado',
  roto_deforme: 'RotoDeforme',
  caducado: 'Caducado',
  derrame_accidente: 'DerrameAccidente',
  error_pesaje: 'ErrorPesaje',
  merma_horneado: 'MermaHorneado',
  otro: 'Otro',
};

const MOVEMENT_TYPE_FROM_API: Record<string, MovementType> = {
  Entry: 'entry',
  ExitBatch: 'exit_batch',
  ExitWaste: 'exit_waste',
  ExitSale: 'exit_sale',
  Adjustment: 'adjustment',
  Reversal: 'reversal',
};

export function mapPaymentMethodFromApi(raw: string): PaymentMethod {
  return raw === 'LinkDePago' ? 'Link de Pago' : (raw as PaymentMethod);
}

export function mapPaymentMethodToApi(method: PaymentMethod): string {
  return method === 'Link de Pago' ? 'LinkDePago' : method;
}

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
    paymentMethod: mapPaymentMethodToApi(sale.paymentMethod),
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
  const allocations: SaleAllocation[] = (dto.allocations ?? []).map((a) => ({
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
    paymentMethod: mapPaymentMethodFromApi(dto.paymentMethod),
    paymentStatus: dto.paymentStatus as PaymentStatus,
    notes: dto.notes,
    invoiceId: dto.invoiceId,
    allocations,
  };
}

export function toDomainIngredient(dto: IngredientDto): Ingredient {
  return {
    id: dto.id,
    name: dto.name,
    category: dto.category as IngredientCategory,
    purchasePackageQuantity: dto.purchasePackageQuantity,
    purchasePackageUnit: dto.purchasePackageUnit as UnitOfMeasure,
    purchaseCost: dto.purchaseCost,
    currentStock: dto.currentStock,
    minStockAlert: dto.minStockAlert,
    notes: dto.notes,
  };
}

export function toDomainProduct(dto: ProductDto): Product {
  return {
    id: dto.id,
    name: dto.name,
    category: dto.category as ProductCategory,
    description: dto.description,
    ingredients: dto.ingredients.map((r) => ({
      ingredientId: r.ingredientId,
      name: r.name,
      quantity: r.quantity,
      recipeUnit: r.recipeUnit as UnitOfMeasure,
      calculatedCost: r.calculatedCost,
    })),
    otherDirectCosts: dto.otherDirectCosts,
    batchYieldUnits: dto.batchYieldUnits,
    yieldUnitName: dto.yieldUnitName,
    suggestedMarginPercent: dto.suggestedMarginPercent,
    sellingPrice: dto.sellingPrice,
    notes: dto.notes,
    imageUrl: dto.imageUrl,
  };
}

export function toDomainBatch(dto: ProductionBatchDto): ProductionBatch {
  return {
    id: dto.id,
    batchCode: dto.batchCode,
    date: dto.date,
    productId: dto.productId,
    productName: dto.productName,
    numberOfBatches: dto.numberOfBatches,
    unitsPerBatch: dto.unitsPerBatch,
    totalUnitsProduced: dto.totalUnitsProduced,
    totalSuppliesCost: dto.totalSuppliesCost,
    costPerUnit: dto.costPerUnit,
    unitsSold: dto.unitsSold,
    notes: dto.notes,
    status: BATCH_STATUS_FROM_API[dto.status] ?? (dto.status as BatchStatus),
  };
}

export function toDomainInvoice(dto: InvoiceDto): Invoice {
  return {
    id: dto.id,
    invoiceNumber: dto.invoiceNumber,
    issueDate: dto.issueDate,
    dueDate: dto.dueDate,
    businessName: dto.businessName,
    businessTaxId: dto.businessTaxId,
    businessAddress: dto.businessAddress,
    businessPhone: dto.businessPhone,
    businessEmail: dto.businessEmail,
    customerName: dto.customerName,
    customerTaxId: dto.customerTaxId,
    customerAddress: dto.customerAddress,
    customerPhone: dto.customerPhone,
    customerEmail: dto.customerEmail,
    items: dto.items,
    subtotal: dto.subtotal,
    taxRatePercent: dto.taxRatePercent,
    taxAmount: dto.taxAmount,
    total: dto.total,
    paymentMethod: dto.paymentMethod,
    status: dto.status as InvoiceStatus,
    notes: dto.notes,
    saleId: dto.saleId,
  };
}

export function toDomainWaste(dto: WasteDto): WasteRecord {
  return {
    id: dto.id,
    date: dto.date,
    type: WASTE_TYPE_FROM_API[dto.type] ?? (dto.type as WasteType),
    itemId: dto.itemId,
    itemName: dto.itemName,
    quantity: dto.quantity,
    unit: dto.unit,
    directCostLost: dto.directCostLost,
    potentialRevenueLost: dto.potentialRevenueLost,
    reason: WASTE_REASON_FROM_API[dto.reason] ?? (dto.reason as WasteReason),
    notes: dto.notes,
  };
}

export function toApiWasteType(type: WasteType): string {
  return WASTE_TYPE_TO_API[type];
}

export function toApiWasteReason(reason: WasteReason): string {
  return WASTE_REASON_TO_API[reason];
}

export function toDomainBusinessProfile(dto: BusinessProfileDto): BusinessProfile {
  return {
    ...dto,
    currencyCode: dto.currencyCode as Currency,
  };
}

export function toDomainInventoryMovement(dto: InventoryMovementDto): InventoryMovement {
  return {
    id: dto.id,
    type: MOVEMENT_TYPE_FROM_API[dto.type] ?? (dto.type as MovementType),
    date: dto.date,
    ingredientId: dto.ingredientId,
    batchId: dto.batchId,
    saleId: dto.saleId,
    wasteId: dto.wasteId,
    quantity: dto.quantity,
    unit: dto.unit,
    unitCost: dto.unitCost,
    referenceId: dto.referenceMovementId,
    notes: dto.notes,
  };
}
