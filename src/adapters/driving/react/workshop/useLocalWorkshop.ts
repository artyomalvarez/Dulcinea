import { useAppStore } from '../../../../shared/store/useAppStore';
import type { Workshop } from './types';

/**
 * Modo demostración: envuelve el store local (Zustand + localStorage) con la
 * misma interfaz asíncrona que el modo servidor. No cambia su comportamiento.
 */
export function useLocalWorkshop(): Workshop {
  const s = useAppStore();
  return {
    mode: 'local',
    canResetData: true,
    deleteInvoiceMeansVoid: false,
    business: s.business,
    ingredients: s.ingredients,
    products: s.products,
    batches: s.batches,
    sales: s.sales,
    invoices: s.invoices,
    wastes: s.wastes,
    saveProduct: async (p) => s.saveProduct(p),
    deleteProduct: async (id) => s.deleteProduct(id),
    saveIngredient: async (i) => s.saveIngredient(i),
    deleteIngredient: async (id) => s.deleteIngredient(id),
    updateIngredientStock: async (id, stock) => s.updateIngredientStock(id, stock),
    saveBatch: async (b) => s.saveBatch(b),
    deleteBatch: async (id) => s.deleteBatch(id),
    saveSale: async (sale) => s.saveSale(sale),
    deleteSale: async (id) => s.deleteSale(id),
    saveInvoice: async (inv) => s.saveInvoice(inv),
    deleteInvoice: async (id) => s.deleteInvoice(id),
    updateInvoiceStatus: async (id, status) => s.updateInvoiceStatus(id, status),
    saveWaste: async (w) => s.saveWaste(w),
    deleteWaste: async (id) => s.deleteWaste(id),
    saveBusiness: async (p) => s.saveBusiness(p),
    exportBackup: async () => s.exportBackup(),
    importBackup: async (json) => s.importBackup(json),
    resetToDefaults: async () => s.resetToDefaults(),
    clearAllData: async () => s.clearAllData(),
  };
}
