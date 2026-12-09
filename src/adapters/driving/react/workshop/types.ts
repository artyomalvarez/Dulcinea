import type {
  BusinessProfile,
  Ingredient,
  Invoice,
  InvoiceStatus,
  Product,
  ProductionBatch,
  Sale,
  WasteRecord,
} from '../../../../entities';

export interface WorkshopData {
  business: BusinessProfile;
  ingredients: Ingredient[];
  products: Product[];
  batches: ProductionBatch[];
  sales: Sale[];
  invoices: Invoice[];
  wastes: WasteRecord[];
}

/**
 * Acciones asíncronas de la UI. En modo local resuelven al instante; en modo
 * servidor esperan la respuesta de la API y LANZAN un DomainError si falla.
 */
export interface WorkshopActions {
  saveProduct(product: Product): Promise<void>;
  deleteProduct(id: string): Promise<void>;
  saveIngredient(ingredient: Ingredient): Promise<void>;
  deleteIngredient(id: string): Promise<void>;
  updateIngredientStock(id: string, newStock: number): Promise<void>;
  saveBatch(batch: ProductionBatch): Promise<void>;
  deleteBatch(id: string): Promise<void>;
  saveSale(sale: Sale): Promise<void>;
  deleteSale(id: string): Promise<void>;
  saveInvoice(invoice: Invoice): Promise<void>;
  deleteInvoice(id: string): Promise<void>;
  updateInvoiceStatus(id: string, status: InvoiceStatus): Promise<void>;
  saveWaste(waste: WasteRecord): Promise<void>;
  deleteWaste(id: string): Promise<void>;
  saveBusiness(profile: BusinessProfile): Promise<void>;
  exportBackup(): Promise<string>;
  importBackup(json: string): Promise<boolean>;
  resetToDefaults(): Promise<void>;
  clearAllData(): Promise<void>;
}

export interface Workshop extends WorkshopData, WorkshopActions {
  mode: 'local' | 'remote';
  /** Restablecer ejemplos / borrar todo solo existe en modo local. */
  canResetData: boolean;
  /** En el servidor las facturas no se borran: se anulan. */
  deleteInvoiceMeansVoid: boolean;
}
