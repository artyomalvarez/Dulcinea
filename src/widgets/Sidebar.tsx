import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  CakeSlice,
  Boxes,
  ChefHat,
  ShoppingBag,
  TrendingUp,
  Receipt,
  Settings,
  DatabaseBackup,
  MoreHorizontal,
  X,
  Wheat,
  Plus,
  MessageCircle,
  Clock,
  Bookmark,
  Calculator,
  ArrowRight,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { BusinessProfile } from '../entities';
import { DulcineaLogoIcon } from '../shared/ui';
import { ActiveTab } from './Header';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  business: BusinessProfile;
  lowStockCount: number;
  productsCount?: number;
  isDrawerOpen?: boolean;
  onCloseDrawer?: () => void;
  isDesktopOpen?: boolean;
  onToggleDesktopSidebar?: () => void;
  /** Solo en modo servidor: cierra la sesión de verdad. */
  onLogout?: () => void;
  onOpenSaleModal?: () => void;
  onOpenBatchModal?: () => void;
  onOpenShoppingList?: () => void;
  onOpenBakerConversion?: () => void;
  onOpenSettings: () => void;
  onOpenBackup: () => void;
}

interface NavItem {
  id: ActiveTab;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
  badgeColor?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  business,
  lowStockCount,
  productsCount = 14,
  isDrawerOpen = false,
  onCloseDrawer,
  isDesktopOpen = true,
  onToggleDesktopSidebar,
  onLogout,
  onOpenSaleModal,
  onOpenBatchModal,
  onOpenShoppingList,
  onOpenBakerConversion,
  onOpenSettings,
  onOpenBackup,
}) => {
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);

  // Close drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDrawerOpen && onCloseDrawer) {
        onCloseDrawer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen, onCloseDrawer]);

  const desktopNavItems: NavItem[] = [
    { id: 'dashboard', label: 'Inicio', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'products', label: 'Productos', icon: <CakeSlice className="w-4 h-4" />, badge: productsCount },
    {
      id: 'inventory',
      label: 'Inventario',
      icon: <Boxes className="w-4 h-4" />,
      badge: lowStockCount > 0 ? lowStockCount : undefined,
    },
    { id: 'production', label: 'Producción', icon: <ChefHat className="w-4 h-4" />, badge: 'En horno', badgeColor: 'bg-emerald-500/20 text-emerald-400' },
    { id: 'sales', label: 'Ventas', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'finances', label: 'Finanzas', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'invoicing', label: 'Facturación', icon: <Receipt className="w-4 h-4" /> },
  ];

  const mobileNavItems: { id: ActiveTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'dashboard', label: 'Inicio', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'products', label: 'Recetas', icon: <CakeSlice className="w-5 h-5" /> },
    { id: 'production', label: 'Lotes', icon: <ChefHat className="w-5 h-5" /> },
    {
      id: 'inventory',
      label: 'Insumos',
      icon: <Boxes className="w-5 h-5" />,
      badge: lowStockCount > 0 ? lowStockCount : undefined,
    },
    { id: 'sales', label: 'Ventas', icon: <ShoppingBag className="w-5 h-5" /> },
  ];

  const displayName = (business.businessName || 'Dulcinea')
    .replace(/Dulce Canela/gi, 'Dulcinea')
    .replace(/DulceCosto/gi, 'Dulcinea');

  const isMoreActive = activeTab === 'finances' || activeTab === 'invoicing';

  const handleNavigateAndClose = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (onCloseDrawer) onCloseDrawer();
    setIsMoreMenuOpen(false);
  };

  return (
    <>
      {/* Desktop Collapsible Sidebar (YouTube Style: docked directly below top navbar, no duplicate logo) */}
      <aside
        className={`hidden md:flex md:flex-col md:fixed md:top-16 md:bottom-0 md:left-0 bg-dc-sidebar text-white border-r border-dc-sidebar-border z-30 no-print font-['Plus_Jakarta_Sans',sans-serif] md:w-52 lg:w-52 transition-transform duration-300 ease-in-out ${
          isDesktopOpen ? 'md:translate-x-0' : 'md:-translate-x-full'
        }`}
        aria-label="Barra lateral del taller"
      >
        {/* 7 Modules Navigation (Directly starts with navigation items) */}
        <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto" aria-label="Navegación principal">
          <div className="px-2 pb-2 text-[10px] font-mono uppercase tracking-wider font-semibold text-[#A5A798]">
            Flujo del Taller
          </div>
          {desktopNavItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-dc-brand text-white font-bold shadow-md shadow-[#590907]/20'
                    : 'text-[#D4D5CC] hover:bg-dc-sidebar-hover hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className={isActive ? 'text-white' : 'text-[#A5A798]'}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-bold font-mono shrink-0 ${
                      item.badgeColor
                        ? item.badgeColor
                        : isActive
                        ? 'bg-[#E8D2B5] text-[#590907]'
                        : 'bg-dc-brand-soft text-white shadow-xs'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          {/* Herramientas y Acciones Rápidas */}
          {(onOpenSaleModal || onOpenBatchModal || onOpenBakerConversion) && (
            <div className="pt-3 mt-3 border-t border-dc-sidebar-border space-y-1.5">
              <div className="px-2 pb-0.5 text-[10px] font-mono uppercase tracking-wider font-semibold text-[#A5A798]">
                Herramientas
              </div>
              {onOpenSaleModal && (
                <button
                  type="button"
                  onClick={onOpenSaleModal}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-bold text-white bg-dc-brand hover:bg-dc-brand-hover border border-[#E8D2B5]/15 shadow-xs transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <ShoppingBag className="w-4 h-4 shrink-0 text-[#E8D2B5]" />
                    <span className="truncate">+ Venta</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#E8D2B5]/80" />
                </button>
              )}
              {onOpenBatchModal && (
                <button
                  type="button"
                  onClick={onOpenBatchModal}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold text-[#E8D2B5] bg-dc-sidebar-btn hover:bg-dc-sidebar-btn-hover border border-[#E8D2B5]/20 transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <ChefHat className="w-4 h-4 shrink-0 text-[#E8D2B5]" />
                    <span className="truncate">+ Hornear Lote</span>
                  </span>
                </button>
              )}
              {onOpenBakerConversion && (
                <button
                  type="button"
                  onClick={onOpenBakerConversion}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold text-[#D4D5CC] bg-dc-sidebar-btn hover:bg-dc-sidebar-btn-hover border border-dc-sidebar-border transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Wheat className="w-4 h-4 shrink-0 text-[#A5A798]" />
                    <span className="truncate">Balanza &amp; %</span>
                  </span>
                </button>
              )}
            </div>
          )}
        </nav>

        {/* Bottom Configuration Shortcuts */}
        <div className="p-2.5 border-t border-dc-sidebar-border space-y-0.5">
          <div className="px-2 pb-0.5 text-[10px] font-mono uppercase tracking-wider font-semibold text-[#A5A798]">
            Sistema
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#D4D5CC] hover:bg-dc-sidebar-hover hover:text-white transition-colors cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-[#E8D2B5]" />
            <span className="truncate">Configuración</span>
          </button>
          <button
            type="button"
            onClick={onOpenBackup}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#D4D5CC] hover:bg-dc-sidebar-hover hover:text-white transition-colors cursor-pointer"
          >
            <DatabaseBackup className="w-3.5 h-3.5 text-[#A5A798]" />
            <span className="truncate">Respaldos</span>
          </button>
        </div>
      </aside>

      {/* MOBILE HAMBURGER DRAWER MENU (Docked below top navbar, YouTube style) */}
      {isDrawerOpen && (
        <div className="md:hidden fixed inset-x-0 top-16 bottom-0 z-40 flex no-print">
          {/* Backdrop Dimmer Overlay with Smooth Opacity/Blur Transition */}
          <div
            aria-hidden="true"
            onClick={onCloseDrawer}
            className="fixed inset-x-0 top-16 bottom-0 bg-black/60 backdrop-blur-[3px] transition-all duration-300 cursor-pointer animate-in fade-in"
            title="Toca fuera para cerrar"
          />

          {/* Drawer Navigation Menu with Smooth Slide-in */}
          <aside
            className="relative z-20 w-[82%] max-w-[300px] h-full bg-dc-sidebar-drawer flex flex-col shadow-2xl border-r border-dc-sidebar-border/80 transform translate-x-0 transition-transform duration-300 animate-in slide-in-from-left"
            id="drawer-panel"
            aria-label="Menú Hamburguesa Taller"
          >
            {/* Shift / User Mini Badge Header */}
            <div className="p-3.5 border-b border-dc-sidebar-border/80 flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span className="text-[#DCDDD5] font-medium text-[11.5px]">
                  Turno Mañana &bull; Chef {business.ownerName || 'Camila'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-dc-sidebar-hover text-[#C7C8BE] px-1.5 py-0.5 rounded font-mono">
                  v1.4
                </span>
                <button
                  type="button"
                  onClick={onCloseDrawer}
                  aria-label="Cerrar menú"
                  className="w-7 h-7 rounded-lg bg-dc-sidebar-hover hover:bg-[#2E2E36] text-[#C2C3B8] hover:text-white flex items-center justify-center transition-all cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Navigation Links Container (Scrollable) */}
            <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5">
              {/* SECTION 1: FLUJO DEL TALLER */}
              <div>
                <div className="px-2.5 mb-2.5 flex items-center justify-between">
                  <span className="text-[10.5px] font-mono uppercase tracking-wider font-semibold text-[#A5A798]">
                    Flujo del Taller
                  </span>
                  <span className="text-[10px] text-[#8B8D7F]">Operativo</span>
                </div>

                <nav className="space-y-1">
                  {/* Inicio */}
                  <button
                    type="button"
                    onClick={() => handleNavigateAndClose('dashboard')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                      activeTab === 'dashboard'
                        ? 'bg-dc-brand text-white font-medium shadow-md shadow-[#590907]/20'
                        : 'text-[#D4D5CC] hover:text-white hover:bg-dc-sidebar-hover'
                    }`}
                  >
                    <div className="flex items-center space-x-3.5">
                      <LayoutDashboard className="w-4 h-4 text-[#A5A798]" />
                      <span className="text-[13.5px]">Inicio</span>
                    </div>
                  </button>

                  {/* Productos */}
                  <button
                    type="button"
                    onClick={() => handleNavigateAndClose('products')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                      activeTab === 'products'
                        ? 'bg-dc-brand text-white font-medium shadow-md shadow-[#590907]/20'
                        : 'text-[#D4D5CC] hover:text-white hover:bg-dc-sidebar-hover'
                    }`}
                  >
                    <div className="flex items-center space-x-3.5">
                      <CakeSlice className="w-4 h-4 text-[#A5A798]" />
                      <span className="text-[13.5px]">Productos</span>
                    </div>
                    <span className="text-[11px] text-[#8B8D7F]">{productsCount}</span>
                  </button>

                  {/* Inventario with Alert Badge */}
                  <button
                    type="button"
                    onClick={() => handleNavigateAndClose('inventory')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                      activeTab === 'inventory'
                        ? 'bg-dc-brand text-white font-medium shadow-md shadow-[#590907]/20'
                        : 'text-[#D4D5CC] hover:text-white hover:bg-dc-sidebar-hover'
                    }`}
                  >
                    <div className="flex items-center space-x-3.5">
                      <Boxes className="w-4 h-4 text-[#A5A798]" />
                      <span className="text-[13.5px]">Inventario</span>
                    </div>
                    {lowStockCount > 0 && (
                      <span className="w-5 h-5 rounded-full bg-dc-brand-soft text-white text-[11px] font-bold flex items-center justify-center shadow-xs shadow-red-900/40 border border-white/20">
                        {lowStockCount}
                      </span>
                    )}
                  </button>

                  {/* Producción */}
                  <button
                    type="button"
                    onClick={() => handleNavigateAndClose('production')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                      activeTab === 'production'
                        ? 'bg-dc-brand text-white font-medium shadow-md shadow-[#590907]/20'
                        : 'text-[#D4D5CC] hover:text-white hover:bg-dc-sidebar-hover'
                    }`}
                  >
                    <div className="flex items-center space-x-3.5">
                      <ChefHat className="w-4 h-4 text-[#A5A798]" />
                      <span className="text-[13.5px]">Producción</span>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 px-1.5 py-0.5 rounded">
                      En horno
                    </span>
                  </button>

                  {/* Ventas */}
                  <button
                    type="button"
                    onClick={() => handleNavigateAndClose('sales')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                      activeTab === 'sales'
                        ? 'bg-dc-brand text-white font-medium shadow-md shadow-[#590907]/20'
                        : 'text-[#D4D5CC] hover:text-white hover:bg-dc-sidebar-hover'
                    }`}
                  >
                    <div className="flex items-center space-x-3.5">
                      <ShoppingBag className="w-4 h-4 text-[#A5A798]" />
                      <span className="text-[13.5px]">Ventas</span>
                    </div>
                  </button>

                  {/* Finanzas */}
                  <button
                    type="button"
                    onClick={() => handleNavigateAndClose('finances')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                      activeTab === 'finances'
                        ? 'bg-dc-brand text-white font-medium shadow-md shadow-[#590907]/20'
                        : 'text-[#D4D5CC] hover:text-white hover:bg-dc-sidebar-hover'
                    }`}
                  >
                    <div className="flex items-center space-x-3.5">
                      <TrendingUp className="w-4 h-4 text-[#A5A798]" />
                      <span className="text-[13.5px]">Finanzas</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
                  </button>

                  {/* Facturación */}
                  <button
                    type="button"
                    onClick={() => handleNavigateAndClose('invoicing')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                      activeTab === 'invoicing'
                        ? 'bg-dc-brand text-white font-medium shadow-md shadow-[#590907]/20'
                        : 'text-[#D4D5CC] hover:text-white hover:bg-dc-sidebar-hover'
                    }`}
                  >
                    <div className="flex items-center space-x-3.5">
                      <Receipt className="w-4 h-4 text-[#A5A798]" />
                      <span className="text-[13.5px]">Facturación</span>
                    </div>
                  </button>
                </nav>
              </div>

              {/* SECTION 2: ACCIONES RÁPIDAS / ATAJOS */}
              <div>
                <div className="px-2.5 mb-2 flex items-center justify-between">
                  <span className="text-[10.5px] font-mono uppercase tracking-wider font-semibold text-[#A5A798]">
                    Acciones Rápidas
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenSaleModal) onOpenSaleModal();
                      if (onCloseDrawer) onCloseDrawer();
                    }}
                    className="flex flex-col items-start p-2.5 rounded-xl bg-dc-sidebar-tile hover:bg-dc-sidebar-tile-hover border border-dc-sidebar-border text-left transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#DEC29F] mb-1.5" />
                    <span className="text-[11.5px] text-[#d1e0ed] font-medium leading-tight">
                      Registrar Venta
                    </span>
                    <span className="text-[9.5px] text-[#6d889e] mt-0.5">Mostrador</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenBatchModal) onOpenBatchModal();
                      if (onCloseDrawer) onCloseDrawer();
                    }}
                    className="flex flex-col items-start p-2.5 rounded-xl bg-dc-sidebar-tile hover:bg-dc-sidebar-tile-hover border border-dc-sidebar-border text-left transition-colors cursor-pointer"
                  >
                    <ChefHat className="w-3.5 h-3.5 text-[#E8D2B5] mb-1.5" />
                    <span className="text-[11.5px] text-[#F4EDE3] font-medium leading-tight">
                      Hornear Lote
                    </span>
                    <span className="text-[9.5px] text-[#A5A798] mt-0.5">Producción</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenBakerConversion) onOpenBakerConversion();
                      if (onCloseDrawer) onCloseDrawer();
                    }}
                    className="flex flex-col items-start p-2.5 rounded-xl bg-dc-sidebar-tile hover:bg-dc-sidebar-tile-hover border border-dc-sidebar-border text-left transition-colors cursor-pointer"
                  >
                    <Wheat className="w-3.5 h-3.5 text-[#A5A798] mb-1.5" />
                    <span className="text-[11.5px] text-[#F4EDE3] font-medium leading-tight">
                      Balanza &amp; %
                    </span>
                    <span className="text-[9.5px] text-[#A5A798] mt-0.5">Pesaje &amp; escala</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenShoppingList) {
                        onOpenShoppingList();
                      } else {
                        handleNavigateAndClose('inventory');
                      }
                    }}
                    className="flex flex-col items-start p-2.5 rounded-xl bg-dc-sidebar-tile hover:bg-dc-sidebar-tile-hover border border-dc-sidebar-border text-left transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#A3C49A] mb-1.5" />
                    <span className="text-[11.5px] text-[#F4EDE3] font-medium leading-tight">
                      Pedir Insumos
                    </span>
                    <span className="text-[9.5px] text-[#A5A798] mt-0.5">
                      {lowStockCount > 0 ? `${lowStockCount} alertas` : 'Compras'}
                    </span>
                  </button>
                </div>
              </div>

              {/* SECTION 3: SISTEMA */}
              <div>
                <div className="px-2.5 mb-2 flex items-center justify-between">
                  <span className="text-[10.5px] font-mono uppercase tracking-wider font-semibold text-[#A5A798]">
                    Sistema
                  </span>
                </div>
                <nav className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenSettings();
                      if (onCloseDrawer) onCloseDrawer();
                    }}
                    className="w-full flex items-center space-x-3.5 px-3.5 py-2 rounded-xl text-[#D4D5CC] hover:text-white hover:bg-dc-sidebar-hover transition-colors cursor-pointer text-left"
                  >
                    <Settings className="w-4 h-4 text-[#E8D2B5]" />
                    <span className="text-[13px]">Configuración del Negocio</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenBackup();
                      if (onCloseDrawer) onCloseDrawer();
                    }}
                    className="w-full flex items-center space-x-3.5 px-3.5 py-2 rounded-xl text-[#D4D5CC] hover:text-white hover:bg-dc-sidebar-hover transition-colors cursor-pointer text-left"
                  >
                    <DatabaseBackup className="w-4 h-4 text-[#A5A798]" />
                    <span className="text-[13px]">Respaldos y Restauración</span>
                  </button>
                </nav>
              </div>

              {/* SECTION 4: TU CUENTA / HISTORIAL */}
              <div className="pt-2 border-t border-[#213446]">
                <div className="px-2.5 mb-2 flex items-center justify-between text-[#C2C3B8]">
                  <span className="text-[11px] font-medium flex items-center space-x-1.5">
                    <span>Atajos Rápidos</span>
                    <ArrowRight className="w-3 h-3 opacity-70" />
                  </span>
                </div>
                <nav className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenBakerConversion) onOpenBakerConversion();
                      if (onCloseDrawer) onCloseDrawer();
                    }}
                    className="w-full flex items-center space-x-3 px-3 py-1.5 rounded-lg text-[12.5px] text-[#C2C3B8] hover:text-white hover:bg-dc-sidebar-btn cursor-pointer text-left"
                  >
                    <Wheat className="w-3.5 h-3.5 text-[#DEC29F]" />
                    <span>Varita &amp; % Panadero</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateAndClose('production')}
                    className="w-full flex items-center space-x-3 px-3 py-1.5 rounded-lg text-[12.5px] text-[#C2C3B8] hover:text-white hover:bg-dc-sidebar-btn cursor-pointer text-left"
                  >
                    <Clock className="w-3.5 h-3.5 text-[#C2C3B8]" />
                    <span>Historial de Producción</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateAndClose('products')}
                    className="w-full flex items-center space-x-3 px-3 py-1.5 rounded-lg text-[12.5px] text-[#C2C3B8] hover:text-white hover:bg-dc-sidebar-btn cursor-pointer text-left"
                  >
                    <Bookmark className="w-3.5 h-3.5 text-[#C2C3B8]" />
                    <span>Recetas &amp; Fórmulas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateAndClose('finances')}
                    className="w-full flex items-center space-x-3 px-3 py-1.5 rounded-lg text-[12.5px] text-[#C2C3B8] hover:text-white hover:bg-dc-sidebar-btn cursor-pointer text-left"
                  >
                    <Calculator className="w-3.5 h-3.5 text-[#C2C3B8]" />
                    <span>Costeo &amp; Cotizaciones</span>
                  </button>
                </nav>
              </div>
            </div>

            {/* Bottom User Profile Bar (Footer del Sidebar) */}
            <div className="p-3.5 bg-dc-sidebar border-t border-dc-sidebar-border flex items-center justify-between">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#242429] border border-[#590907]/60 overflow-hidden flex items-center justify-center text-[#E8D2B5] font-medium text-xs shrink-0">
                  <span>CA</span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[12px] font-semibold text-white leading-tight truncate">
                    {business.ownerName || 'Camila Albarracín'}
                  </span>
                  <span className="text-[10px] text-[#A5A798]">Maestra Pastelera</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onLogout ?? onCloseDrawer}
                className="w-8 h-8 rounded-lg text-[#A5A798] hover:text-[#E8D2B5] hover:bg-dc-sidebar-btn flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title={onLogout ? 'Cerrar sesión' : 'Cerrar Cajón'}
                aria-label={onLogout ? 'Cerrar sesión' : 'Cerrar Cajón'}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-dc-elevated/95 backdrop-blur-xl border-t border-dc-border/60 shadow-[0_-2px_12px_rgba(45,30,24,0.06)] no-print font-['Plus_Jakarta_Sans',sans-serif]"
        aria-label="Navegación móvil inferior"
      >
        <div className="flex items-center justify-around h-16 px-1 max-w-lg mx-auto">
          {mobileNavItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMoreMenuOpen(false);
                }}
                className={`relative flex flex-col items-center justify-center min-w-[54px] min-h-[48px] gap-0.5 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-dc-accent font-bold'
                    : 'text-dc-ink-muted hover:text-dc-ink'
                }`}
              >
                <div className="relative">
                  {item.icon}
                  {item.badge !== undefined && (
                    <span className="absolute -top-1 -right-2 px-1 py-0.2 rounded-full text-[9px] bg-dc-brand-soft text-white font-mono font-bold leading-none">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] leading-tight">{item.label}</span>
              </button>
            );
          })}

          {/* More button on mobile (Finances, Invoicing, Settings) */}
          <button
            type="button"
            onClick={() => setIsMoreMenuOpen(!isMoreMenuOpen)}
            className={`flex flex-col items-center justify-center min-w-[54px] min-h-[48px] gap-0.5 transition-colors cursor-pointer ${
              isMoreActive || isMoreMenuOpen
                ? 'text-dc-accent font-bold'
                : 'text-dc-ink-muted hover:text-dc-ink'
            }`}
          >
            <MoreHorizontal className="w-5 h-5" />
            <span className="font-mono text-[11px] leading-tight">Más</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Popover Drawer */}
      {isMoreMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex flex-col justify-end no-print"
          onClick={() => setIsMoreMenuOpen(false)}
        >
          <div
            className="bg-dc-card rounded-t-3xl p-5 border-t border-dc-border shadow-2xl space-y-3 pb-20 animate-in slide-in-from-bottom duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-dc-border/50">
              <span className="font-bold text-sm text-dc-ink font-mono uppercase tracking-wider">
                Módulos Adicionales
              </span>
              <button
                type="button"
                onClick={() => setIsMoreMenuOpen(false)}
                className="p-1 text-dc-ink-muted hover:text-dc-ink rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('finances');
                  setIsMoreMenuOpen(false);
                }}
                className={`p-3.5 rounded-2xl border text-left flex flex-col gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'finances'
                    ? 'bg-dc-hover border-dc-brand text-dc-accent font-bold'
                    : 'bg-dc-card border-dc-border/60 text-dc-ink hover:bg-dc-hover'
                }`}
              >
                <TrendingUp className="w-5 h-5 text-dc-ok-icon" />
                <span className="text-sm font-semibold">Finanzas &amp; Mermas</span>
                <span className="text-[11px] text-dc-ink-muted">Rentabilidad y costos</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('invoicing');
                  setIsMoreMenuOpen(false);
                }}
                className={`p-3.5 rounded-2xl border text-left flex flex-col gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'invoicing'
                    ? 'bg-dc-hover border-dc-brand text-dc-accent font-bold'
                    : 'bg-dc-card border-dc-border/60 text-dc-ink hover:bg-dc-hover'
                }`}
              >
                <Receipt className="w-5 h-5 text-dc-accent" />
                <span className="text-sm font-semibold">Facturación</span>
                <span className="text-[11px] text-dc-ink-muted">Emisión y PDF</span>
              </button>
            </div>

            <div className="pt-2 flex items-center justify-between gap-2 border-t border-dc-border/50">
              <button
                type="button"
                onClick={() => {
                  setIsMoreMenuOpen(false);
                  onOpenBackup();
                }}
                className="flex-1 py-2 px-3 rounded-xl border border-dc-border bg-dc-card text-xs font-semibold text-dc-ink-muted flex items-center justify-center gap-1.5 font-mono cursor-pointer"
              >
                <DatabaseBackup className="w-3.5 h-3.5 text-dc-accent" />
                <span>Respaldos</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMoreMenuOpen(false);
                  onOpenSettings();
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-dc-brand text-white text-xs font-bold flex items-center justify-center gap-1.5 font-mono shadow-xs cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Ajustes</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
