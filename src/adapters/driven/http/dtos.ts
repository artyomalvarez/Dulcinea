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

export interface IngredientDto {
  id: string;
  name: string;
  category: string;
  purchasePackageQuantity: number;
  purchasePackageUnit: string;
  purchaseCost: number;
  currentStock: number;
  minStockAlert?: number;
  notes?: string;
}

export interface RecipeIngredientDto {
  ingredientId: string;
  name: string;
  quantity: number;
  recipeUnit: string;
  calculatedCost: number;
}

export interface ProductDto {
  id: string;
  name: string;
  category: string;
  description?: string;
  ingredients: RecipeIngredientDto[];
  otherDirectCosts: number;
  batchYieldUnits: number;
  yieldUnitName: string;
  suggestedMarginPercent: number;
  sellingPrice: number;
  notes?: string;
  imageUrl?: string;
}

export interface ProductionBatchDto {
  id: string;
  batchCode: string;
  date: string;
  productId: string;
  productName: string;
  numberOfBatches: number;
  unitsPerBatch: number;
  totalUnitsProduced: number;
  totalSuppliesCost: number;
  costPerUnit: number;
  unitsSold: number;
  notes?: string;
  status: string;
}

export interface InvoiceItemDto {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface InvoiceDto {
  id: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  businessName: string;
  businessTaxId: string;
  businessAddress: string;
  businessPhone: string;
  businessEmail: string;
  customerName: string;
  customerTaxId?: string;
  customerAddress?: string;
  customerPhone?: string;
  customerEmail?: string;
  items: InvoiceItemDto[];
  subtotal: number;
  taxRatePercent: number;
  taxAmount: number;
  total: number;
  paymentMethod: string;
  status: string;
  notes?: string;
  saleId?: string;
  electronicCufe?: string;
  electronicStatus?: string;
}

export interface WasteDto {
  id: string;
  date: string;
  type: string;
  itemId?: string;
  itemName: string;
  quantity: number;
  unit: string;
  directCostLost: number;
  potentialRevenueLost: number;
  reason: string;
  notes?: string;
}

export interface BusinessProfileDto {
  id: string;
  businessName: string;
  tagline: string;
  taxId: string;
  ownerName: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  city: string;
  currencySymbol: string;
  currencyCode: string;
  defaultTaxRate: number;
  taxName: string;
  invoicePrefix: string;
  nextInvoiceNumber: number;
  invoiceFooterMessage: string;
}

export interface InventoryMovementDto {
  id: string;
  type: string;
  date: string;
  ingredientId?: string;
  batchId?: string;
  saleId?: string;
  wasteId?: string;
  quantity: number;
  unit: string;
  unitCost?: number;
  referenceMovementId?: string;
  notes?: string;
}

export interface ImportBackupResponseDto {
  dryRun: boolean;
  success: boolean;
}
