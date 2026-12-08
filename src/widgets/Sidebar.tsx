import React, { useEffect, useMemo, useState } from 'react';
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
  ArrowRight,
  LogOut,
  Flame,
  Timer,
} from 'lucide-react';
import { BusinessProfile, Product } from '../entities';
import { PRODUCT_FALLBACK_SVG } from '../shared/ui';
import { ActiveTab } from './Header';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  business: BusinessProfile;
  lowStockCount: number;
  productsCount?: number;
  activeBatchesCount?: number;
  topProducts?: Product[];
  isDemoMode?: boolean;
  isDrawerOpen?: boolean;
  onCloseDrawer?: () => void;
  isDesktopOpen?: boolean;
  onToggleDesktopSidebar?: () => void;
  /** Solo en modo servidor: cierra la sesión de verdad. */
  onLogout?: () => void;
  onQuickSellProduct?: (product: Product) => void;
  onOpenSaleModal?: () => void;
  onOpenBatchModal?: () => void;
  onOpenShoppingList?: () => void;
  onOpenBakerConversion?: () => void;
  onOpenWorkshopTools?: () => void;
  onOpenSettings: () => void;
  onOpenBackup: () => void;
}

interface NavItem {
  id: ActiveTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | string;
  badgeColor?: string;
}

const MOBILE_BAR_ORDER: ActiveTab[] = ['dashboard', 'products', 'production', 'inventory', 'sales'];

function buildInitials(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
  return letters || 'DL';
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  business,
  lowStockCount,
  productsCount = 0,
  activeBatchesCount = 0,
  topProducts = [],
  isDemoMode = false,
  isDrawerOpen = false,
  onCloseDrawer,
  isDesktopOpen = true,
  onLogout,
  onQuickSellProduct,
  onOpenSaleModal,
  onOpenBatchModal,
  onOpenShoppingList,
  onOpenBakerConversion,
  onOpenWorkshopTools,
  onOpenSettings,
  onOpenBackup,
}) => {
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);

  // Cerrar cajón móvil con Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDrawerOpen && onCloseDrawer) {
        onCloseDrawer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen, onCloseDrawer]);

  // Fuente única de verdad para escritorio expandido, riel 72px, cajón móvil y barra inferior
  const navItems: NavItem[] = useMemo(
    () => [
      { id: 'dashboard', label: 'Inicio', shortLabel: 'Inicio', icon: LayoutDashboard },
      {
        id: 'products',
        label: 'Recetas',
        shortLabel: 'Recetas',
        icon: CakeSlice,
        badge: productsCount > 0 ? productsCount : undefined,
      },
      {
        id: 'inventory',
        label: 'Ingredientes',
        shortLabel: 'Insumos',
        icon: Boxes,
        badge: lowStockCount > 0 ? lowStockCount : undefined,
      },
      {
        id: 'production',
        label: 'Horneadas',
        shortLabel: 'Hornear',
        icon: ChefHat,
        badge: activeBatchesCount > 0 ? activeBatchesCount : undefined,
        badgeColor: 'bg-emerald-500/20 text-emerald-300',
      },
      { id: 'sales', label: 'Ventas', shortLabel: 'Ventas', icon: ShoppingBag },
      { id: 'finances', label: 'Finanzas', shortLabel: 'Finanzas', icon: TrendingUp },
      { id: 'invoicing', label: 'Facturas', shortLabel: 'Facturas', icon: Receipt },
    ],
    [productsCount, lowStockCount, activeBatchesCount]
  );

  const mobileBarItems = useMemo(
    () =>
      MOBILE_BAR_ORDER.map((id) => navItems.find((item) => item.id === id)).filter(
        (item): item is NavItem => Boolean(item)
      ),
    [navItems]
  );

  const displayName = (business.businessName || 'Dulcinea')
    .replace(/Dulce Canela/gi, 'Dulcinea')
    .replace(/DulceCosto/gi, 'Dulcinea');

  const ownerLabel = business.ownerName?.trim() || displayName || 'Mi Taller';
  const ownerInitials = buildInitials(ownerLabel);
  const statusSubtitle = isDemoMode ? 'Modo Demostración' : 'Cuenta conectada';

  const isMoreActive = activeTab === 'finances' || activeTab === 'invoicing';

  const handleNavigateAndClose = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (onCloseDrawer) onCloseDrawer();
    setIsMoreMenuOpen(false);
  };

  const renderNavButtons = (collapsed: boolean, closeDrawerOnClick = false) =>
    navItems.map((item) => {
      const Icon = item.icon;
      const isActive = activeTab === item.id;

      if (collapsed) {
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavigateAndClose(item.id)}
            title={item.label}
            aria-label={item.label}
            className={`relative w-full min-h-[54px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              isActive
                ? 'bg-dc-brand text-white font-bold shadow-md shadow-[#590907]/20'
                : 'text-[#D4D5CC] hover:bg-dc-sidebar-hover hover:text-white'
            }`}
          >
            <div className="relative">
              <Icon className={`w-[22px] h-[22px] ${isActive ? 'text-white' : 'text-[#C2C3B8]'}`} />
              {item.badge !== undefined && (
                <span className="absolute -top-1.5 -right-2 px-1 min-w-[16px] h-4 rounded-full text-[10px] font-bold font-mono flex items-center justify-center bg-dc-brand-soft text-white">
                  {item.badge}
                </span>
              )}
            </div>
            <span className="text-[11px] leading-tight truncate max-w-full">{item.shortLabel}</span>
          </button>
        );
      }

      return (
        <button
          key={item.id}
          type="button"
          onClick={() => (closeDrawerOnClick ? handleNavigateAndClose(item.id) : setActiveTab(item.id))}
          className={`w-full min-h-[48px] flex items-center justify-between px-3 py-2 rounded-xl text-[15px] font-semibold transition-all duration-150 cursor-pointer ${
            isActive
              ? 'bg-dc-brand text-white font-bold shadow-md shadow-[#590907]/20'
              : 'text-[#D4D5CC] hover:bg-dc-sidebar-hover hover:text-white'
          }`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <Icon
              className={`w-[22px] h-[22px] shrink-0 ${isActive ? 'text-white' : 'text-[#B4B5AA]'}`}
            />
            <span className="truncate">{item.label}</span>
          </span>
          {item.badge !== undefined && (
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold font-mono shrink-0 ${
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
    });

  return (
    <>
      {/* Desktop YouTube-Style Sidebar (Expandida 240px <-> Riel colapsado 72px) */}
      <aside
        className={`hidden md:flex md:flex-col md:fixed md:top-16 md:bottom-0 md:left-0 bg-dc-sidebar text-white border-r border-dc-sidebar-border z-30 no-print font-['Plus_Jakarta_Sans',sans-serif] transition-[width] duration-200 ease-in-out ${
          isDesktopOpen ? 'md:w-60' : 'md:w-[72px]'
        }`}
        aria-label="Barra lateral del taller"
      >
        <nav
          className={`flex-1 overflow-y-auto ${
            isDesktopOpen ? 'px-2.5 py-3.5 space-y-1' : 'px-1.5 py-3 space-y-1.5'
          }`}
          aria-label="Navegación principal"
        >
          {isDesktopOpen && (
            <div className="px-2 pb-1.5 text-[11px] font-mono uppercase tracking-wider font-semibold text-[#A5A798]">
              Mi Obrador
            </div>
          )}

          {renderNavButtons(!isDesktopOpen)}

          {/* Bloque estilo "Suscripciones": Lo que más vendo hoy (1 toque para vender) */}
          {topProducts.length > 0 && onQuickSellProduct && (
            <div className={`pt-3 mt-3 border-t border-dc-sidebar-border ${isDesktopOpen ? 'space-y-1.5' : 'space-y-2'}`}>
              {isDesktopOpen && (
                <div className="px-2 pb-0.5 flex items-center justify-between text-[11px] font-mono uppercase tracking-wider font-semibold text-[#A5A798]">
                  <span>Lo que más vendo</span>
                  <Flame className="w-3.5 h-3.5 text-[#E8D2B5]" />
                </div>
              )}
              {topProducts.slice(0, 4).map((prod) => (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => onQuickSellProduct(prod)}
                  title={`Vender ${prod.name} en 1 toque`}
                  className={
                    isDesktopOpen
                      ? 'w-full min-h-[44px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-sm font-medium text-[#E8EAE0] hover:bg-dc-sidebar-hover transition-colors cursor-pointer text-left'
                      : 'w-full flex items-center justify-center py-1 rounded-xl hover:bg-dc-sidebar-hover transition-colors cursor-pointer'
                  }
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={prod.imageUrl || PRODUCT_FALLBACK_SVG}
                      alt={prod.name}
                      className="w-8 h-8 rounded-full object-cover border border-[#E8D2B5]/30 shrink-0 bg-dc-sidebar-btn"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = PRODUCT_FALLBACK_SVG;
                      }}
                    />
                    {isDesktopOpen && <span className="truncate">{prod.name}</span>}
                  </span>
                  {isDesktopOpen && <Plus className="w-4 h-4 text-[#E8D2B5] shrink-0" />}
                </button>
              ))}
            </div>
          )}

          {/* Herramientas Rápidas */}
          {(onOpenSaleModal || onOpenBatchModal || onOpenBakerConversion) && (
            <div className="pt-3 mt-3 border-t border-dc-sidebar-border space-y-1.5">
              {isDesktopOpen && (
                <div className="px-2 pb-0.5 text-[11px] font-mono uppercase tracking-wider font-semibold text-[#A5A798]">
                  Acciones
                </div>
              )}

              {onOpenSaleModal && (
                <button
                  type="button"
                  onClick={onOpenSaleModal}
                  title="Registrar nueva venta"
                  className={
                    isDesktopOpen
                      ? 'w-full min-h-[48px] flex items-center justify-between px-3 py-2 rounded-xl text-[15px] font-bold text-white bg-dc-brand hover:bg-dc-brand-hover border border-[#E8D2B5]/15 shadow-xs transition-all cursor-pointer'
                      : 'w-full min-h-[48px] flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-xl text-white bg-dc-brand hover:bg-dc-brand-hover cursor-pointer'
                  }
                >
                  <span className={isDesktopOpen ? 'flex items-center gap-3 min-w-0' : 'flex flex-col items-center gap-0.5'}>
                    <ShoppingBag className="w-[22px] h-[22px] shrink-0 text-[#E8D2B5]" />
                    <span className={isDesktopOpen ? 'truncate' : 'text-[11px] leading-tight'}>
                      {isDesktopOpen ? '+ Venta' : 'Vender'}
                    </span>
                  </span>
                  {isDesktopOpen && <ArrowRight className="w-4 h-4 shrink-0 text-[#E8D2B5]/80" />}
                </button>
              )}

              {onOpenBatchModal && (
                <button
                  type="button"
                  onClick={onOpenBatchModal}
                  title="Hornear nueva tanda"
                  className={
                    isDesktopOpen
                      ? 'w-full min-h-[48px] flex items-center gap-3 px-3 py-2 rounded-xl text-[15px] font-semibold text-[#E8D2B5] bg-dc-sidebar-btn hover:bg-dc-sidebar-btn-hover border border-[#E8D2B5]/20 transition-all cursor-pointer'
                      : 'w-full min-h-[48px] flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-xl text-[#E8D2B5] bg-dc-sidebar-btn hover:bg-dc-sidebar-btn-hover cursor-pointer'
                  }
                >
                  <ChefHat className="w-[22px] h-[22px] shrink-0 text-[#E8D2B5]" />
                  <span className={isDesktopOpen ? 'truncate' : 'text-[11px] leading-tight'}>
                    {isDesktopOpen ? '+ Hornear tanda' : 'Hornear'}
                  </span>
                </button>
              )}

              {onOpenBakerConversion && (
                <button
                  type="button"
                  onClick={onOpenBakerConversion}
                  title="Agrandar o achicar receta"
                  className={
                    isDesktopOpen
                      ? 'w-full min-h-[48px] flex items-center gap-3 px-3 py-2 rounded-xl text-[15px] font-semibold text-[#D4D5CC] bg-dc-sidebar-btn hover:bg-dc-sidebar-btn-hover border border-dc-sidebar-border transition-all cursor-pointer'
                      : 'w-full min-h-[48px] flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-xl text-[#D4D5CC] bg-dc-sidebar-btn hover:bg-dc-sidebar-btn-hover cursor-pointer'
                  }
                >
                  <Wheat className="w-[22px] h-[22px] shrink-0 text-[#B4B5AA]" />
                  <span className={isDesktopOpen ? 'truncate' : 'text-[11px] leading-tight'}>
                    {isDesktopOpen ? 'Ajustar receta' : 'Escalar'}
                  </span>
                </button>
              )}

              {onOpenWorkshopTools && (
                <button
                  type="button"
                  onClick={onOpenWorkshopTools}
                  title="Cierre de caja, encargos, relojes de horno y catálogo"
                  className={
                    isDesktopOpen
                      ? 'w-full min-h-[48px] flex items-center gap-3 px-3 py-2 rounded-xl text-[15px] font-semibold text-[#D4D5CC] bg-dc-sidebar-btn hover:bg-dc-sidebar-btn-hover border border-dc-sidebar-border transition-all cursor-pointer'
                      : 'w-full min-h-[48px] flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-xl text-[#D4D5CC] bg-dc-sidebar-btn hover:bg-dc-sidebar-btn-hover cursor-pointer'
                  }
                >
                  <Timer className="w-[22px] h-[22px] shrink-0 text-[#E8D2B5]" />
                  <span className={isDesktopOpen ? 'truncate' : 'text-[11px] leading-tight'}>
                    {isDesktopOpen ? 'Caja y Horno' : 'Horno'}
                  </span>
                </button>
              )}
            </div>
          )}
        </nav>

        {/* Bottom Configuration + Session */}
        <div className={`border-t border-dc-sidebar-border space-y-1 ${isDesktopOpen ? 'p-2.5' : 'p-1.5'}`}>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Configuración"
            className={
              isDesktopOpen
                ? 'w-full min-h-[44px] flex items-center gap-3 px-3 py-1.5 rounded-xl text-sm font-medium text-[#D4D5CC] hover:bg-dc-sidebar-hover hover:text-white transition-colors cursor-pointer'
                : 'w-full min-h-[44px] flex items-center justify-center rounded-xl text-[#D4D5CC] hover:bg-dc-sidebar-hover hover:text-white cursor-pointer'
            }
          >
            <Settings className="w-5 h-5 text-[#E8D2B5] shrink-0" />
            {isDesktopOpen && <span className="truncate">Configuración</span>}
          </button>

          <button
            type="button"
            onClick={onOpenBackup}
            title="Respaldos"
            className={
              isDesktopOpen
                ? 'w-full min-h-[44px] flex items-center gap-3 px-3 py-1.5 rounded-xl text-sm font-medium text-[#D4D5CC] hover:bg-dc-sidebar-hover hover:text-white transition-colors cursor-pointer'
                : 'w-full min-h-[44px] flex items-center justify-center rounded-xl text-[#D4D5CC] hover:bg-dc-sidebar-hover hover:text-white cursor-pointer'
            }
          >
            <DatabaseBackup className="w-5 h-5 text-[#A5A798] shrink-0" />
            {isDesktopOpen && <span className="truncate">Respaldos</span>}
          </button>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className={
                isDesktopOpen
                  ? 'w-full min-h-[44px] flex items-center gap-3 px-3 py-1.5 rounded-xl text-sm font-medium text-[#E8D2B5] hover:bg-dc-sidebar-hover transition-colors cursor-pointer'
                  : 'w-full min-h-[44px] flex items-center justify-center rounded-xl text-[#E8D2B5] hover:bg-dc-sidebar-hover cursor-pointer'
              }
            >
              <LogOut className="w-5 h-5 shrink-0" />
              {isDesktopOpen && <span className="truncate">Cerrar sesión</span>}
            </button>
          )}
        </div>
      </aside>

      {/* MOBILE HAMBURGER DRAWER MENU (Unificado con navItems) */}
      {isDrawerOpen && (
        <div className="md:hidden fixed inset-x-0 top-16 bottom-0 z-40 flex no-print">
          <div
            aria-hidden="true"
            onClick={onCloseDrawer}
            className="fixed inset-x-0 top-16 bottom-0 bg-black/60 backdrop-blur-[3px] transition-all duration-300 cursor-pointer animate-in fade-in"
            title="Toca fuera para cerrar"
          />

          <aside
            className="relative z-20 w-[84%] max-w-[310px] h-full bg-dc-sidebar-drawer flex flex-col shadow-2xl border-r border-dc-sidebar-border/80 transform translate-x-0 transition-transform duration-300 animate-in slide-in-from-left"
            id="drawer-panel"
            aria-label="Menú Hamburguesa Taller"
          >
            <div className="p-3.5 border-b border-dc-sidebar-border/80 flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                </span>
                <span className="text-[#DCDDD5] font-semibold text-sm truncate">
                  {displayName} &bull; {statusSubtitle}
                </span>
              </div>
              <button
                type="button"
                onClick={onCloseDrawer}
                aria-label="Cerrar menú"
                className="w-9 h-9 rounded-lg bg-dc-sidebar-hover hover:bg-[#2E2E36] text-[#C2C3B8] hover:text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5">
              <div>
                <div className="px-2.5 mb-2 text-[11px] font-mono uppercase tracking-wider font-semibold text-[#A5A798]">
                  Mi Obrador
                </div>
                <nav className="space-y-1">{renderNavButtons(false, true)}</nav>
              </div>

              {topProducts.length > 0 && onQuickSellProduct && (
                <div>
                  <div className="px-2.5 mb-2 flex items-center justify-between text-[11px] font-mono uppercase tracking-wider font-semibold text-[#A5A798]">
                    <span>Lo que más vendo hoy</span>
                    <Flame className="w-3.5 h-3.5 text-[#E8D2B5]" />
                  </div>
                  <div className="space-y-1">
                    {topProducts.slice(0, 4).map((prod) => (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => {
                          onQuickSellProduct(prod);
                          if (onCloseDrawer) onCloseDrawer();
                        }}
                        className="w-full min-h-[48px] flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-dc-sidebar-tile hover:bg-dc-sidebar-tile-hover border border-dc-sidebar-border text-sm text-white cursor-pointer text-left"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={prod.imageUrl || PRODUCT_FALLBACK_SVG}
                            alt={prod.name}
                            className="w-8 h-8 rounded-full object-cover shrink-0"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = PRODUCT_FALLBACK_SVG;
                            }}
                          />
                          <span className="truncate font-medium">{prod.name}</span>
                        </span>
                        <span className="text-xs font-bold text-[#E8D2B5] shrink-0">Vender</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="px-2.5 mb-2 text-[11px] font-mono uppercase tracking-wider font-semibold text-[#A5A798]">
                  Acciones Rápidas
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenSaleModal) onOpenSaleModal();
                      if (onCloseDrawer) onCloseDrawer();
                    }}
                    className="flex flex-col items-start min-h-[64px] p-3 rounded-xl bg-dc-sidebar-tile hover:bg-dc-sidebar-tile-hover border border-dc-sidebar-border text-left transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[#DEC29F] mb-1.5" />
                    <span className="text-xs text-[#F4EDE3] font-semibold leading-tight">
                      Registrar Venta
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenBatchModal) onOpenBatchModal();
                      if (onCloseDrawer) onCloseDrawer();
                    }}
                    className="flex flex-col items-start min-h-[64px] p-3 rounded-xl bg-dc-sidebar-tile hover:bg-dc-sidebar-tile-hover border border-dc-sidebar-border text-left transition-colors cursor-pointer"
                  >
                    <ChefHat className="w-4 h-4 text-[#E8D2B5] mb-1.5" />
                    <span className="text-xs text-[#F4EDE3] font-semibold leading-tight">
                      Hornear Tanda
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenBakerConversion) onOpenBakerConversion();
                      if (onCloseDrawer) onCloseDrawer();
                    }}
                    className="flex flex-col items-start min-h-[64px] p-3 rounded-xl bg-dc-sidebar-tile hover:bg-dc-sidebar-tile-hover border border-dc-sidebar-border text-left transition-colors cursor-pointer"
                  >
                    <Wheat className="w-4 h-4 text-[#A5A798] mb-1.5" />
                    <span className="text-xs text-[#F4EDE3] font-semibold leading-tight">
                      Agrandar Receta
                    </span>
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
                    className="flex flex-col items-start min-h-[64px] p-3 rounded-xl bg-dc-sidebar-tile hover:bg-dc-sidebar-tile-hover border border-dc-sidebar-border text-left transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 text-[#A3C49A] mb-1.5" />
                    <span className="text-xs text-[#F4EDE3] font-semibold leading-tight">
                      Pedir Ingredientes
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <div className="px-2.5 mb-2 text-[11px] font-mono uppercase tracking-wider font-semibold text-[#A5A798]">
                  Sistema
                </div>
                <nav className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenSettings();
                      if (onCloseDrawer) onCloseDrawer();
                    }}
                    className="w-full min-h-[48px] flex items-center space-x-3.5 px-3.5 py-2 rounded-xl text-[15px] text-[#D4D5CC] hover:text-white hover:bg-dc-sidebar-hover transition-colors cursor-pointer text-left"
                  >
                    <Settings className="w-[22px] h-[22px] text-[#E8D2B5]" />
                    <span>Configuración</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenBackup();
                      if (onCloseDrawer) onCloseDrawer();
                    }}
                    className="w-full min-h-[48px] flex items-center space-x-3.5 px-3.5 py-2 rounded-xl text-[15px] text-[#D4D5CC] hover:text-white hover:bg-dc-sidebar-hover transition-colors cursor-pointer text-left"
                  >
                    <DatabaseBackup className="w-[22px] h-[22px] text-[#A5A798]" />
                    <span>Respaldos</span>
                  </button>
                </nav>
              </div>
            </div>

            {/* Bottom User Profile Bar (Datos reales de la cuenta o taller) */}
            <div className="p-3.5 bg-dc-sidebar border-t border-dc-sidebar-border flex items-center justify-between">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#242429] border border-[#590907]/60 flex items-center justify-center text-[#E8D2B5] font-bold text-xs shrink-0">
                  <span>{ownerInitials}</span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-semibold text-white leading-tight truncate">
                    {ownerLabel}
                  </span>
                  <span className="text-[11px] text-[#A5A798]">{statusSubtitle}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onLogout ?? onCloseDrawer}
                className="w-10 h-10 rounded-lg text-[#A5A798] hover:text-[#E8D2B5] hover:bg-dc-sidebar-btn flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title={onLogout ? 'Cerrar sesión' : 'Cerrar Cajón'}
                aria-label={onLogout ? 'Cerrar sesión' : 'Cerrar Cajón'}
              >
                <LogOut className="w-5 h-5" />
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
          {mobileBarItems.map((item) => {
            const Icon = item.icon;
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
                  <Icon className="w-5 h-5" />
                  {item.badge !== undefined && (
                    <span className="absolute -top-1 -right-2 px-1 py-0.2 rounded-full text-[9px] bg-dc-brand-soft text-white font-mono font-bold leading-none">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] leading-tight">{item.shortLabel}</span>
              </button>
            );
          })}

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
                Más opciones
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
                className={`p-3.5 min-h-[64px] rounded-2xl border text-left flex flex-col gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'finances'
                    ? 'bg-dc-hover border-dc-brand text-dc-accent font-bold'
                    : 'bg-dc-card border-dc-border/60 text-dc-ink hover:bg-dc-hover'
                }`}
              >
                <TrendingUp className="w-5 h-5 text-dc-ok-icon" />
                <span className="text-sm font-semibold">Finanzas y Pérdidas</span>
                <span className="text-[11px] text-dc-ink-muted">Ganancias y costos</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('invoicing');
                  setIsMoreMenuOpen(false);
                }}
                className={`p-3.5 min-h-[64px] rounded-2xl border text-left flex flex-col gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'invoicing'
                    ? 'bg-dc-hover border-dc-brand text-dc-accent font-bold'
                    : 'bg-dc-card border-dc-border/60 text-dc-ink hover:bg-dc-hover'
                }`}
              >
                <Receipt className="w-5 h-5 text-dc-accent" />
                <span className="text-sm font-semibold">Facturación</span>
                <span className="text-[11px] text-dc-ink-muted">Comprobantes y cobros</span>
              </button>
            </div>

            <div className="pt-2 flex items-center justify-between gap-2 border-t border-dc-border/50">
              <button
                type="button"
                onClick={() => {
                  setIsMoreMenuOpen(false);
                  onOpenBackup();
                }}
                className="flex-1 min-h-[44px] py-2 px-3 rounded-xl border border-dc-border bg-dc-card text-xs font-semibold text-dc-ink-muted flex items-center justify-center gap-1.5 font-mono cursor-pointer"
              >
                <DatabaseBackup className="w-4 h-4 text-dc-accent" />
                <span>Respaldos</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMoreMenuOpen(false);
                  onOpenSettings();
                }}
                className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-dc-brand text-white text-xs font-bold flex items-center justify-center gap-1.5 font-mono shadow-xs cursor-pointer"
              >
                <Settings className="w-4 h-4" />
                <span>Ajustes</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
