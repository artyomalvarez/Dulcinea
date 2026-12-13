/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import {
  BusinessProfile,
  Ingredient,
  Invoice,
  Product,
  ProductionBatch,
  Sale,
  WasteRecord,
} from '../entities';
import { useWorkshop, useOfflineSalesQueue, describeError } from '../adapters/driving/react/workshop';
import { useSession } from '../adapters/driving/react/auth';
import { DomainError } from '../domain/errors';
import { StockService, getBackupReminderStatus, readLastBackupAt } from '../shared/lib';
import { useOvenTimers } from '../features/operations/useOvenTimers';
import {
  computeTopSellingProducts,
  readEasyModeEnabled,
  readOwnerPinHash,
  verifyPin,
  writeEasyModeEnabled,
  writeOwnerPin,
} from '../features/easy-mode/easyModePrefs';
import { Header, ActiveTab } from '../widgets/Header';
import { Sidebar } from '../widgets/Sidebar';
import { DulcineaLogoIcon } from '../shared/ui';

// Lazy-loaded pages & modules for optimal bundle splitting
const DashboardPage = lazy(() =>
  import('../pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const InventoryPage = lazy(() =>
  import('../pages/InventoryPage').then((m) => ({ default: m.InventoryPage }))
);
const FinancesPage = lazy(() =>
  import('../pages/FinancesPage').then((m) => ({ default: m.FinancesPage }))
);
const ProductList = lazy(() =>
  import('../features/products/components/ProductList').then((m) => ({ default: m.ProductList }))
);
const ProductionList = lazy(() =>
  import('../features/production/components/ProductionList').then((m) => ({
    default: m.ProductionList,
  }))
);
const ProductionBatchModal = lazy(() =>
  import('../features/production/components/ProductionList').then((m) => ({
    default: m.ProductionBatchModal,
  }))
);
const SalesList = lazy(() =>
  import('../features/sales/components/SalesList').then((m) => ({ default: m.SalesList }))
);
const SaleFormModal = lazy(() =>
  import('../features/sales/components/SaleFormModal').then((m) => ({ default: m.SaleFormModal }))
);
const InvoiceList = lazy(() =>
  import('../features/invoices/components/InvoiceList').then((m) => ({ default: m.InvoiceList }))
);
const InvoiceModal = lazy(() =>
  import('../features/invoices/components/InvoiceModal').then((m) => ({ default: m.InvoiceModal }))
);
const InvoiceViewer = lazy(() =>
  import('../features/invoices/components/InvoiceViewer').then((m) => ({
    default: m.InvoiceViewer,
  }))
);
const ProductFormModal = lazy(() =>
  import('../features/products/components/ProductFormModal').then((m) => ({
    default: m.ProductFormModal,
  }))
);
const LossSimulatorModal = lazy(() =>
  import('../features/loss-simulator/components/LossSimulatorModal').then((m) => ({
    default: m.LossSimulatorModal,
  }))
);
const BakerConversionModal = lazy(() =>
  import('../features/baker-math/components/BakerConversionModal').then((m) => ({
    default: m.BakerConversionModal,
  }))
);
const SettingsModal = lazy(() =>
  import('../widgets/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const EasyModeView = lazy(() =>
  import('../features/easy-mode/EasyModeView').then((m) => ({ default: m.EasyModeView }))
);
const PinGuardModal = lazy(() =>
  import('../features/easy-mode/PinGuardModal').then((m) => ({ default: m.PinGuardModal }))
);
const WorkshopToolsModal = lazy(() =>
  import('../features/operations/WorkshopToolsModal').then((m) => ({ default: m.WorkshopToolsModal }))
);

const TAB_TO_HASH: Record<ActiveTab, string> = {
  dashboard: '#/inicio',
  products: '#/productos',
  inventory: '#/inventario',
  production: '#/produccion',
  sales: '#/ventas',
  finances: '#/finanzas',
  invoicing: '#/facturacion',
};

const HASH_TO_TAB: Record<string, ActiveTab> = {
  '#/inicio': 'dashboard',
  '#/productos': 'products',
  '#/inventario': 'inventory',
  '#/produccion': 'production',
  '#/ventas': 'sales',
  '#/finanzas': 'finances',
  '#/facturacion': 'invoicing',
};

function getTabFromHash(): ActiveTab {
  if (typeof window === 'undefined') return 'dashboard';
  const cleanHash = window.location.hash.split('?')[0] || '';
  return HASH_TO_TAB[cleanHash] || 'dashboard';
}

const PageLoader: React.FC = () => (
  <div className="flex flex-col items-center justify-center py-20 text-dc-ink-muted gap-3">
    <Loader2 className="w-7 h-7 animate-spin text-dc-accent" />
    <span className="text-xs font-mono font-medium">Cargando módulo del obrador...</span>
  </div>
);

export default function App() {
  // Navigation synced with URL Hash
  const [activeTab, setActiveTabState] = useState<ActiveTab>(getTabFromHash);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [inventorySubTab, setInventorySubTab] = useState<'existencias' | 'reposicion' | 'movimientos'>('existencias');
  const [financesSubTab, setFinancesSubTab] = useState<'rentabilidad' | 'costos' | 'mermas'>('rentabilidad');

  const navigateToTab = useCallback((tab: ActiveTab) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      const targetHash = TAB_TO_HASH[tab];
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && !window.location.hash) {
      window.location.hash = TAB_TO_HASH.dashboard;
    }
    const handleHashChange = () => {
      setActiveTabState(getTabFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Desktop Sidebar Collapsible State
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('dulcinea_sidebar_desktop_open');
      if (saved !== null) return saved === 'true';
    }
    return true;
  });

  const toggleDesktopSidebar = useCallback(() => {
    setIsDesktopSidebarOpen((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('dulcinea_sidebar_desktop_open', String(next));
      }
      return next;
    });
  }, []);

  // Keyboard shortcut Ctrl+B or Cmd+B to toggle desktop sidebar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleDesktopSidebar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleDesktopSidebar]);

  // Datos del taller: modo local (navegador) o servidor, según VITE_DATA_SOURCE
  const {
    mode,
    deleteInvoiceMeansVoid,
    business,
    ingredients,
    products,
    batches,
    sales,
    invoices,
    wastes,
    saveProduct,
    deleteProduct,
    saveIngredient,
    deleteIngredient,
    updateIngredientStock,
    saveBatch,
    deleteBatch,
    saveSale,
    deleteSale,
    saveInvoice,
    deleteInvoice,
    updateInvoiceStatus,
    saveWaste,
    deleteWaste,
    saveBusiness,
  } = useWorkshop();
  const session = useSession();
  const ovenTimers = useOvenTimers();
  const [lastBackupIso, setLastBackupIso] = useState<string | null>(() => readLastBackupAt());
  const offlineSales = useOfflineSalesQueue(
    mode === 'remote',
    session.user?.businessId ?? '',
    saveSale
  );

  // Modal UI States
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [preselectedProductForBatch, setPreselectedProductForBatch] = useState<Product | null>(null);
  const [targetYieldForBatch, setTargetYieldForBatch] = useState<number | null>(null);

  const [isSaleModalOpen, setIsSaleModalOpen] = useState(false);
  const [preselectedProductForSale, setPreselectedProductForSale] = useState<Product | null>(null);
  const [saleStockConflictSeq, setSaleStockConflictSeq] = useState(0);

  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [saleForInvoice, setSaleForInvoice] = useState<Sale | null>(null);

  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);
  const [isViewerOpen, setIsViewerOpen] = useState(false);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'settings' | 'backup'>('settings');

  const [isLossSimulatorOpen, setIsLossSimulatorOpen] = useState(false);

  // Baker Math & Conversion Modal
  const [isBakerModalOpen, setIsBakerModalOpen] = useState(false);
  const [bakerModalProduct, setBakerModalProduct] = useState<Product | null>(null);
  const [bakerModalMode, setBakerModalMode] = useState<'factor' | 'bakers' | 'units'>('factor');

  // Modo Fácil + PIN de dueña
  const [isEasyMode, setIsEasyMode] = useState<boolean>(() => readEasyModeEnabled());
  const [ownerPinHash, setOwnerPinHash] = useState<string | null>(() => readOwnerPinHash());
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const [toolsInitialTab, setToolsInitialTab] = useState<'close' | 'orders' | 'timers' | 'catalog'>('close');
  const [pinModal, setPinModal] = useState<{
    mode: 'verify' | 'setup';
    title: string;
    description: string;
    onVerified?: () => void;
  } | null>(null);

  const withPinGuard = (title: string, description: string, action: () => void) => {
    if (!ownerPinHash) {
      action();
      return;
    }
    setPinModal({ mode: 'verify', title, description, onVerified: action });
  };

  const toggleEasyMode = () => {
    if (!isEasyMode) {
      setIsEasyMode(true);
      writeEasyModeEnabled(true);
      return;
    }
    withPinGuard(
      'Volver a Modo Completo',
      'Ingresa el PIN de la dueña para abrir Finanzas, Facturación y Ajustes.',
      () => {
        setIsEasyMode(false);
        writeEasyModeEnabled(false);
      }
    );
  };

  const handleOpenBakerConversion = (
    product?: Product | null,
    mode: 'factor' | 'bakers' | 'units' = 'factor'
  ) => {
    setBakerModalProduct(product || null);
    setBakerModalMode(mode);
    setIsBakerModalOpen(true);
  };

  /**
   * Ejecuta una acción del taller. Si funciona, avisa; si falla (sin stock,
   * sin internet…), explica en palabras simples y devuelve false para que el
   * formulario se quede abierto y la persona no pierda lo que escribió.
   */
  const run = async (
    action: () => Promise<unknown>,
    onSuccess: () => void,
    onError?: (error: unknown) => void
  ): Promise<boolean> => {
    try {
      await action();
      onSuccess();
      return true;
    } catch (error) {
      onError?.(error);
      toast.error(describeError(error));
      return false;
    }
  };

  const notifyWithUndo = (
    message: string,
    restoreAction: () => Promise<unknown>,
    restoredMessage: string
  ) => {
    toast.info(message, {
      duration: 10000,
      action: {
        label: 'Deshacer',
        onClick: () => {
          void run(restoreAction, () => toast.success(restoredMessage));
        },
      },
    });
  };

  const handleSaveProduct = (prod: Product) =>
    run(() => saveProduct(prod), () => toast.success(`Receta "${prod.name}" guardada correctamente.`));

  const handleDeleteProduct = (id: string) => {
    const snapshot = products.find((p) => p.id === id);
    withPinGuard(
      'Eliminar receta',
      `Ingresa el PIN de la dueña para eliminar ${snapshot ? `"${snapshot.name}"` : 'esta receta'}.`,
      () => {
        void run(
          () => deleteProduct(id),
          () => {
            if (snapshot) {
              notifyWithUndo(
                `Producto "${snapshot.name}" eliminado.`,
                () => saveProduct(snapshot),
                `Producto "${snapshot.name}" restaurado.`
              );
            } else {
              toast.info('Producto eliminado del catálogo.');
            }
          }
        );
      }
    );
  };

  const handleSaveIngredient = (ing: Ingredient) =>
    run(() => saveIngredient(ing), () => toast.success(`Insumo "${ing.name}" guardado.`));

  const handleDeleteIngredient = (id: string) => {
    const snapshot = ingredients.find((i) => i.id === id);
    withPinGuard(
      'Eliminar ingrediente',
      `Ingresa el PIN de la dueña para eliminar ${snapshot ? `"${snapshot.name}"` : 'este ingrediente'}.`,
      () => {
        void run(
          () => deleteIngredient(id),
          () => {
            if (snapshot) {
              notifyWithUndo(
                `Insumo "${snapshot.name}" eliminado.`,
                () => saveIngredient(snapshot),
                `Insumo "${snapshot.name}" restaurado.`
              );
            } else {
              toast.info('Insumo eliminado.');
            }
          }
        );
      }
    );
  };

  const handleUpdateIngredientStock = (id: string, newStock: number) =>
    run(() => updateIngredientStock(id, newStock), () => toast.success('Stock de inventario actualizado.'));

  const handleSaveBatch = (batch: ProductionBatch) =>
    run(
      () => saveBatch(batch),
      () => toast.success(`Lote ${mode === 'remote' ? '' : batch.batchCode + ' '}registrado e insumos descontados.`)
    );

  const handleDeleteBatch = (id: string) => {
    const snapshot = batches.find((b) => b.id === id);
    withPinGuard(
      'Eliminar tanda de horno',
      'Ingresa el PIN de la dueña para eliminar esta tanda y restaurar sus ingredientes.',
      () => {
        void run(
          () => deleteBatch(id),
          () => {
            if (snapshot) {
              const restored: ProductionBatch = {
                ...snapshot,
                id: mode === 'remote' ? `batch-undo-${Date.now()}` : snapshot.id,
              };
              notifyWithUndo(
                'Lote eliminado y stock de insumos restaurado.',
                () => saveBatch(restored),
                'Lote restaurado.'
              );
            } else {
              toast.info('Lote eliminado y stock de insumos restaurado.');
            }
          }
        );
      }
    );
  };

  const handleSaveSale = async (sale: Sale): Promise<boolean> => {
    try {
      await saveSale(sale);
      setSaleStockConflictSeq(0);
      toast.success(
        mode === 'remote' ? 'Venta guardada con éxito.' : `Venta ${sale.saleNumber} guardada con éxito.`
      );
      return true;
    } catch (error) {
      if (offlineSales.enqueueIfOffline(sale, error)) {
        setSaleStockConflictSeq(0);
        toast.warning('Tu venta quedó guardada y se enviará cuando vuelva la conexión.');
        return true;
      }
      if (error instanceof DomainError && error.code === 'INSUFFICIENT_STOCK') {
        setSaleStockConflictSeq((n) => n + 1);
      }
      toast.error(describeError(error));
      return false;
    }
  };

  const handleDeleteSale = (id: string) => {
    const snapshot = sales.find((s) => s.id === id);
    withPinGuard(
      'Eliminar venta',
      'Ingresa el PIN de la dueña para eliminar esta venta y devolver las unidades al inventario.',
      () => {
        void run(
          () => deleteSale(id),
          () => {
            if (snapshot) {
              const restored: Sale = {
                ...snapshot,
                id: mode === 'remote' ? `sale-undo-${Date.now()}` : snapshot.id,
              };
              notifyWithUndo(
                'Venta eliminada y stock restaurado.',
                () => saveSale(restored),
                'Venta restaurada.'
              );
            } else {
              toast.info('Venta eliminada y stock restaurado.');
            }
          }
        );
      }
    );
  };

  const handleSaveInvoice = (inv: Invoice) =>
    run(
      () => saveInvoice(inv),
      () => toast.success(mode === 'remote' ? 'Factura generada.' : `Factura ${inv.invoiceNumber} generada.`)
    );

  const handleDeleteInvoice = (id: string) => {
    withPinGuard(
      deleteInvoiceMeansVoid ? 'Anular factura' : 'Eliminar factura',
      'Ingresa el PIN de la dueña para confirmar esta operación sobre la factura.',
      () => {
        void run(
          () => deleteInvoice(id),
          () => toast.info(deleteInvoiceMeansVoid ? 'Factura anulada.' : 'Factura eliminada.')
        );
      }
    );
  };

  const handleUpdateInvoiceStatus = (id: string, status: Invoice['status']) =>
    run(
      () => updateInvoiceStatus(id, status),
      () => {
        if (viewingInvoice && viewingInvoice.id === id) {
          setViewingInvoice({ ...viewingInvoice, status });
        }
        toast.success(`Estado actualizado a "${status}".`);
      }
    );

  const handleSaveWaste = (waste: WasteRecord) =>
    run(() => saveWaste(waste), () => toast.success(`Merma de "${waste.itemName}" registrada.`));

  const handleDeleteWaste = (id: string) => {
    const snapshot = wastes.find((w) => w.id === id);
    withPinGuard(
      'Eliminar registro de pérdida',
      'Ingresa el PIN de la dueña para eliminar este registro de merma.',
      () => {
        void run(
          () => deleteWaste(id),
          () => {
            if (snapshot) {
              const restored: WasteRecord = {
                ...snapshot,
                id: mode === 'remote' ? `waste-undo-${Date.now()}` : snapshot.id,
              };
              notifyWithUndo(
                'Registro de merma eliminado.',
                () => saveWaste(restored),
                'Registro de merma restaurado.'
              );
            } else {
              toast.info('Registro de merma eliminado.');
            }
          }
        );
      }
    );
  };

  const handleSaveBusiness = (updated: BusinessProfile) =>
    run(() => saveBusiness(updated), () => toast.success('Configuración del negocio actualizada.'));

  const lowStockCount = StockService.buildShoppingList(ingredients).items.length;
  const activeBatchesCount = useMemo(
    () =>
      batches.filter(
        (b) => (b.totalUnitsProduced || 0) > (b.unitsSold || 0) && b.status !== 'agotado'
      ).length,
    [batches]
  );
  const topProducts = useMemo(() => computeTopSellingProducts(products, sales, 4), [products, sales]);
  const backupReminder = useMemo(
    () =>
      getBackupReminderStatus({
        isLocalMode: mode === 'local',
        lastBackupIso,
        hasAnyData:
          products.length > 0 || ingredients.length > 0 || sales.length > 0 || batches.length > 0,
      }),
    [mode, lastBackupIso, products.length, ingredients.length, sales.length, batches.length]
  );

  return (
    <div className="min-h-screen bg-dulcinea-dots text-dulcinea-text flex flex-col font-sans selection:bg-dulcinea-copper/30 selection:text-dulcinea-midnight">
      {/* Top Navbar: Full-width YouTube style */}
      <Header
        activeTab={activeTab}
        business={business}
        lowStockCount={lowStockCount}
        isEasyMode={isEasyMode}
        hasPinProtection={Boolean(ownerPinHash)}
        runningOvenTimer={
          ovenTimers.primaryRunning
            ? {
                label: ovenTimers.primaryRunning.timer.label,
                remainingSeconds: ovenTimers.primaryRunning.remainingSeconds,
                runningCount: ovenTimers.primaryRunning.runningCount,
              }
            : null
        }
        onOpenOvenTimers={() => {
          setToolsInitialTab('timers');
          setIsToolsOpen(true);
        }}
        onToggleEasyMode={toggleEasyMode}
        onOpenMobileDrawer={() => setIsMobileDrawerOpen((prev) => !prev)}
        isDesktopSidebarOpen={isDesktopSidebarOpen}
        onToggleDesktopSidebar={toggleDesktopSidebar}
        onNavigateToInventory={() => {
          setInventorySubTab('reposicion');
          navigateToTab('inventory');
        }}
        onOpenSettings={() =>
          withPinGuard(
            'Abrir Ajustes del Negocio',
            'Ingresa el PIN de la dueña para editar configuración.',
            () => {
              setSettingsInitialTab('settings');
              setIsSettingsOpen(true);
            }
          )
        }
        onOpenBackup={() =>
          withPinGuard(
            'Abrir Respaldos',
            'Ingresa el PIN de la dueña para ver o restaurar respaldos.',
            () => {
              setSettingsInitialTab('backup');
              setIsSettingsOpen(true);
            }
          )
        }
      />

      {/* Sidebar: YouTube Style (240px expandida o riel 72px colapsado), oculta en Modo Fácil */}
      {!isEasyMode && (
        <Sidebar
          activeTab={activeTab}
          setActiveTab={navigateToTab}
          business={business}
          lowStockCount={lowStockCount}
          productsCount={products.length}
          activeBatchesCount={activeBatchesCount}
          topProducts={topProducts}
          isDemoMode={mode === 'local'}
          isDrawerOpen={isMobileDrawerOpen}
          onCloseDrawer={() => setIsMobileDrawerOpen(false)}
          onLogout={session.canLogout ? () => void session.logout() : undefined}
          isDesktopOpen={isDesktopSidebarOpen}
          onToggleDesktopSidebar={toggleDesktopSidebar}
          onQuickSellProduct={(product) => {
            setPreselectedProductForSale(product);
            setIsSaleModalOpen(true);
          }}
          onOpenSaleModal={() => {
            setPreselectedProductForSale(null);
            setIsSaleModalOpen(true);
          }}
          onOpenBatchModal={() => {
            setPreselectedProductForBatch(null);
            setTargetYieldForBatch(null);
            setIsBatchModalOpen(true);
          }}
          onOpenShoppingList={() => {
            setInventorySubTab('reposicion');
            navigateToTab('inventory');
          }}
          onOpenBakerConversion={() => handleOpenBakerConversion(null, 'factor')}
          onOpenWorkshopTools={() => {
            setToolsInitialTab('close');
            setIsToolsOpen(true);
          }}
          onOpenSettings={() => {
            setSettingsInitialTab('settings');
            setIsSettingsOpen(true);
          }}
          onOpenBackup={() => {
            setSettingsInitialTab('backup');
            setIsSettingsOpen(true);
          }}
        />
      )}

      {/* Main Content Area: Padded pt-16 for header and dynamic sidebar/rail */}
      <div
        className={`flex-1 flex flex-col min-w-0 pt-16 transition-[padding] duration-200 ease-in-out ${
          isEasyMode ? 'md:pl-0' : isDesktopSidebarOpen ? 'md:pl-60' : 'md:pl-[72px]'
        }`}
      >
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 md:pb-12">
          {mode === 'remote' && offlineSales.pendingCount > 0 && (
            <div
              role="status"
              className="mb-4 p-3.5 rounded-2xl border border-amber-300 bg-dc-warn-bg flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-dc-ink"
            >
              <span className="font-semibold">
                Tienes {offlineSales.pendingCount}{' '}
                {offlineSales.pendingCount === 1
                  ? 'venta guardada sin internet.'
                  : 'ventas guardadas sin internet.'}{' '}
                Se enviarán automáticamente cuando vuelva la conexión.
              </span>
              <button
                type="button"
                disabled={offlineSales.isSyncing}
                onClick={() => void offlineSales.syncNow()}
                className="px-3.5 py-1.5 rounded-xl bg-dc-brand hover:bg-dc-brand-hover disabled:opacity-50 text-white font-bold cursor-pointer shrink-0"
              >
                {offlineSales.isSyncing ? 'Enviando...' : 'Reintentar ahora'}
              </button>
            </div>
          )}
          <Suspense fallback={<PageLoader />}>
            {isEasyMode ? (
              <EasyModeView
                business={business}
                products={products}
                ingredients={ingredients}
                batches={batches}
                sales={sales}
                hasPin={Boolean(ownerPinHash)}
                onSaveSale={handleSaveSale}
                onSaveBatch={handleSaveBatch}
                onSaveWaste={handleSaveWaste}
                onConfigurePin={() =>
                  withPinGuard(
                    'PIN actual de dueña',
                    'Confirma tu PIN actual antes de definir uno nuevo.',
                    () =>
                      setPinModal({
                        mode: 'setup',
                        title: ownerPinHash ? 'Cambiar PIN de dueña' : 'Crear PIN de dueña',
                        description: 'Elige 4 a 6 números para proteger Finanzas, Facturas y Modo Completo.',
                      })
                  )
                }
                onExitEasyMode={toggleEasyMode}
              />
            ) : (
            <>
            {activeTab === 'dashboard' && (
              <DashboardPage
                products={products}
                batches={batches}
                sales={sales}
                ingredients={ingredients}
                wastes={wastes}
                invoices={invoices}
                business={business}
                onNavigateToInvoices={() => navigateToTab('invoicing')}
                onOpenWorkshopTools={(tab) => {
                  setToolsInitialTab(tab);
                  setIsToolsOpen(true);
                }}
                onOpenSaleModal={() => {
                  setPreselectedProductForSale(null);
                  setIsSaleModalOpen(true);
                }}
                onOpenBatchModal={() => {
                  setPreselectedProductForBatch(null);
                  setTargetYieldForBatch(null);
                  setIsBatchModalOpen(true);
                }}
                onNavigateToIngredients={() => {
                  setInventorySubTab('reposicion');
                  navigateToTab('inventory');
                }}
                onNavigateToCatalog={() => {
                  navigateToTab('products');
                }}
                onNavigateToWorkshop={() => {
                  navigateToTab('production');
                }}
                onOpenCalculator={() => {
                  setFinancesSubTab('costos');
                  navigateToTab('finances');
                }}
                onOpenLossSimulator={() => setIsLossSimulatorOpen(true)}
                onOpenBakerConversion={() => handleOpenBakerConversion(null, 'factor')}
                backupReminder={backupReminder}
                onOpenBackup={() =>
                  withPinGuard(
                    'Abrir Respaldos',
                    'Ingresa el PIN de la dueña para ver o restaurar respaldos.',
                    () => {
                      setSettingsInitialTab('backup');
                      setIsSettingsOpen(true);
                    }
                  )
                }
              />
            )}

            {activeTab === 'products' && (
              <ProductList
                products={products}
                onOpenCreateModal={() => {
                  setEditingProduct(null);
                  setIsProductModalOpen(true);
                }}
                onEditProduct={(product) => {
                  setEditingProduct(product);
                  setIsProductModalOpen(true);
                }}
                onDeleteProduct={handleDeleteProduct}
                onMakeBatch={(product) => {
                  setPreselectedProductForBatch(product);
                  setTargetYieldForBatch(null);
                  setIsBatchModalOpen(true);
                }}
                onOpenBakerConversion={handleOpenBakerConversion}
                business={business}
              />
            )}

            {activeTab === 'inventory' && (
              <InventoryPage
                ingredients={ingredients}
                products={products}
                batches={batches}
                wastes={wastes}
                business={business}
                initialSubTab={inventorySubTab}
                onSaveIngredient={handleSaveIngredient}
                onDeleteIngredient={handleDeleteIngredient}
                onUpdateIngredientStock={handleUpdateIngredientStock}
                onOpenLossSimulator={() => setIsLossSimulatorOpen(true)}
              />
            )}

            {activeTab === 'production' && (
              <ProductionList
                batches={batches}
                products={products}
                business={business}
                onSaveBatch={handleSaveBatch}
                onDeleteBatch={handleDeleteBatch}
                onOpenSaleModalForProduct={(product) => {
                  setPreselectedProductForSale(product);
                  setIsSaleModalOpen(true);
                }}
                onOpenNewModal={() => {
                  setPreselectedProductForBatch(null);
                  setTargetYieldForBatch(null);
                  setIsBatchModalOpen(true);
                }}
              />
            )}

            {activeTab === 'sales' && (
              <SalesList
                sales={sales}
                products={products}
                batches={batches}
                business={business}
                onSaveSale={handleSaveSale}
                onDeleteSale={handleDeleteSale}
                onGenerateInvoiceFromSale={(sale) => {
                  setSaleForInvoice(sale);
                  setIsInvoiceModalOpen(true);
                }}
                stockConflictSeq={saleStockConflictSeq}
                onOpenNewModal={() => {
                  setPreselectedProductForSale(null);
                  setIsSaleModalOpen(true);
                }}
              />
            )}

            {activeTab === 'finances' && (
              <FinancesPage
                products={products}
                batches={batches}
                sales={sales}
                wastes={wastes}
                business={business}
                initialSubTab={financesSubTab}
                onOpenLossSimulator={() => setIsLossSimulatorOpen(true)}
                onDeleteWaste={handleDeleteWaste}
              />
            )}

            {activeTab === 'invoicing' && (
              <InvoiceList
                invoices={invoices}
                business={business}
                onOpenCreateModal={() => {
                  setSaleForInvoice(null);
                  setIsInvoiceModalOpen(true);
                }}
                onViewInvoice={(inv) => {
                  setViewingInvoice(inv);
                  setIsViewerOpen(true);
                }}
                onDeleteInvoice={handleDeleteInvoice}
                onUpdateInvoiceStatus={handleUpdateInvoiceStatus}
              />
            )}
            </>
            )}
          </Suspense>
        </main>

        <footer className="bg-dc-surface/90 backdrop-blur-xs border-t border-dc-border py-4 text-center text-xs text-dc-ink-muted no-print">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <DulcineaLogoIcon size={22} className="rounded-md shadow-2xs" />
              <span className="font-semibold text-dc-accent font-serif">
                {business.businessName || 'Dulcinea'} &bull; Taller de Masas &amp; Obrador
              </span>
            </div>
            <span className="font-mono text-[11px] text-dc-ink-muted bg-dc-elevated px-3 py-1 rounded-full border border-dc-border">
              Costo Unitario = Ingredientes ÷ ¿Cuántas salen? | Ganancia = Venta - Costo
            </span>
          </div>
        </footer>
      </div>

      {/* Lazy-Loaded Modals */}
      <Suspense fallback={null}>
        {isProductModalOpen && (
          <ProductFormModal
            isOpen={isProductModalOpen}
            onClose={() => {
              setIsProductModalOpen(false);
              setEditingProduct(null);
            }}
            product={editingProduct}
            ingredients={ingredients}
            business={business}
            onSave={handleSaveProduct}
          />
        )}

        {isBatchModalOpen && (
          <ProductionBatchModal
            isOpen={isBatchModalOpen}
            onClose={() => {
              setIsBatchModalOpen(false);
              setPreselectedProductForBatch(null);
              setTargetYieldForBatch(null);
            }}
            onSaveBatch={handleSaveBatch}
            products={products}
            batchesCount={batches.length}
            business={business}
            preselectedProduct={preselectedProductForBatch}
            initialTargetYield={targetYieldForBatch}
          />
        )}

        {isSaleModalOpen && (
          <SaleFormModal
            isOpen={isSaleModalOpen}
            onClose={() => {
              setIsSaleModalOpen(false);
              setPreselectedProductForSale(null);
              setSaleStockConflictSeq(0);
            }}
            onSaveSale={handleSaveSale}
            products={products}
            batches={batches}
            salesCount={sales.length}
            business={business}
            preselectedProduct={preselectedProductForSale}
            stockConflictSeq={saleStockConflictSeq}
          />
        )}

        {isInvoiceModalOpen && (
          <InvoiceModal
            isOpen={isInvoiceModalOpen}
            onClose={() => {
              setIsInvoiceModalOpen(false);
              setSaleForInvoice(null);
            }}
            onSaveInvoice={handleSaveInvoice}
            business={business}
            products={products}
            initialSale={saleForInvoice}
          />
        )}

        {isViewerOpen && viewingInvoice && (
          <InvoiceViewer
            isOpen={isViewerOpen}
            onClose={() => setIsViewerOpen(false)}
            invoice={viewingInvoice}
            business={business}
            onUpdateStatus={(st) => handleUpdateInvoiceStatus(viewingInvoice.id, st)}
          />
        )}

        {isLossSimulatorOpen && (
          <LossSimulatorModal
            isOpen={isLossSimulatorOpen}
            onClose={() => setIsLossSimulatorOpen(false)}
            products={products}
            ingredients={ingredients}
            wastes={wastes}
            business={business}
            onSaveWaste={handleSaveWaste}
            onDeleteWaste={handleDeleteWaste}
          />
        )}

        {isBakerModalOpen && (
          <BakerConversionModal
            isOpen={isBakerModalOpen}
            onClose={() => {
              setIsBakerModalOpen(false);
              setBakerModalProduct(null);
            }}
            products={products}
            initialProduct={bakerModalProduct}
            initialMode={bakerModalMode}
            business={business}
            onStartBatchWithScaled={(product, targetYield) => {
              setPreselectedProductForBatch(product);
              setTargetYieldForBatch(targetYield);
              setIsBatchModalOpen(true);
            }}
          />
        )}

        {isSettingsOpen && (
          <SettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            business={business}
            onSaveBusiness={handleSaveBusiness}
            initialTab={settingsInitialTab}
            onBackupDownloaded={(iso) => setLastBackupIso(iso)}
          />
        )}

        {pinModal && (
          <PinGuardModal
            isOpen={Boolean(pinModal)}
            mode={pinModal.mode}
            title={pinModal.title}
            description={pinModal.description}
            onVerify={(pin) => {
              if (!verifyPin(pin, ownerPinHash)) return false;
              const nextAction = pinModal.onVerified;
              setPinModal(null);
              nextAction?.();
              return true;
            }}
            onSaveNewPin={(newPin) => {
              const savedHash = writeOwnerPin(newPin);
              setOwnerPinHash(savedHash);
              setPinModal(null);
              toast.success('PIN de dueña guardado.');
            }}
            onCancel={() => setPinModal(null)}
          />
        )}

        {isToolsOpen && (
          <WorkshopToolsModal
            isOpen={isToolsOpen}
            initialTab={toolsInitialTab}
            onClose={() => setIsToolsOpen(false)}
            business={business}
            products={products}
            sales={sales}
            ovenTimers={{
              timers: ovenTimers.timers,
              onAddTimer: ovenTimers.addTimer,
              onToggleTimer: ovenTimers.toggleTimer,
              onAddMinute: ovenTimers.addMinute,
              onResetTimer: ovenTimers.resetTimer,
              onRemoveTimer: ovenTimers.removeTimer,
            }}
          />
        )}
      </Suspense>
    </div>
  );
}
