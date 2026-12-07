import React, { useState } from 'react';
import {
  Bell,
  Settings,
  DatabaseBackup,
  AlertTriangle,
  Menu,
  Sun,
  Moon,
} from 'lucide-react';
import { BusinessProfile } from '../entities';
import { useTheme } from '../shared/lib/theme';
import { DulcineaLogoIcon } from '../shared/ui';

export type ActiveTab =
  | 'dashboard'
  | 'products'
  | 'inventory'
  | 'production'
  | 'sales'
  | 'finances'
  | 'invoicing';

const SECTION_META: Record<ActiveTab, { title: string; subtitle: string; shortTag: string }> = {
  dashboard: {
    title: 'Inicio del Taller',
    subtitle: 'Resumen operativo, existencias del día y rentabilidad',
    shortTag: 'Inicio',
  },
  products: {
    title: 'Productos y Recetas',
    subtitle: 'Catálogo de fórmulas, costos por porción y precios de venta',
    shortTag: 'Recetas',
  },
  inventory: {
    title: 'Inventario de Materias Primas',
    subtitle: 'Existencias actuales, reposición de stock y movimientos',
    shortTag: 'Insumos',
  },
  production: {
    title: 'Producción y Lotes',
    subtitle: 'Control de horneadas, disponibilidad en vitrina e historial',
    shortTag: 'Lotes',
  },
  sales: {
    title: 'Ventas y Pedidos',
    subtitle: 'Registro rápido de entregas, ticket promedio e ingresos',
    shortTag: 'Ventas',
  },
  finances: {
    title: 'Finanzas, Costos y Mermas',
    subtitle: 'Análisis de rentabilidad, simulador de costeo y pérdidas',
    shortTag: 'Finanzas',
  },
  invoicing: {
    title: 'Facturación',
    subtitle: 'Comprobantes fiscales, estados de cobro e impresión PDF',
    shortTag: 'Facturas',
  },
};

const AVATAR_IMG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAs00HhBfzyVs1iYDwPY9ncUmxDkcLmG_aQLhVCIXjWzGUcmslLMJSK3zBRyYCGm9NNuEZLf443GeUgiwlg6y2siaZYLy7rSn87rhS95SrSmgvPtBgAPzIv66qllvO0C4x7S2Zrad2V3Y--RMGgXEKGTHMs2CPZFCCJmNjgOsjrsr1nPxIOb8gJIsNK7CZ_d62klqVlzyGwq7zaYdkw5AS_4ux3LCTtckOHCugaMWk';

interface HeaderProps {
  activeTab: ActiveTab;
  business: BusinessProfile;
  lowStockCount?: number;
  onNavigateToInventory?: () => void;
  onOpenSettings: () => void;
  onOpenBackup: () => void;
  onOpenMobileDrawer?: () => void;
  isDesktopSidebarOpen?: boolean;
  onToggleDesktopSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  business,
  lowStockCount = 0,
  onNavigateToInventory,
  onOpenSettings,
  onOpenBackup,
  onOpenMobileDrawer,
  isDesktopSidebarOpen = true,
  onToggleDesktopSidebar,
}) => {
  const [avatarError, setAvatarError] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const meta = SECTION_META[activeTab];
  const displayName = (business.businessName || 'Dulcinea')
    .replace(/Dulce Canela/gi, 'Dulcinea')
    .replace(/DulceCosto/gi, 'Dulcinea');

  const ownerInitials = (business.ownerName || 'Dulcinea')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'DC';

  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-16 bg-dc-surface/95 backdrop-blur-xl border-b border-dc-border/40 shadow-[0_1px_8px_rgba(45,30,24,0.04)] no-print">
      <div className="w-full px-3 sm:px-5 lg:px-6 h-full flex items-center justify-between gap-3">
        {/* Left: YouTube-Style Hamburger Toggle + Brand Identity */}
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={onOpenMobileDrawer}
            aria-label="Abrir menú de navegación"
            className="md:hidden w-10 h-10 rounded-xl bg-dc-sidebar-btn hover:bg-dc-sidebar-btn-hover text-white flex items-center justify-center border border-dc-sidebar-border shadow-sm transition-all active:scale-95 group focus:outline-hidden cursor-pointer shrink-0"
            title="Abrir Menú"
          >
            <Menu className="w-5 h-5 text-white group-hover:scale-110 transition-transform" />
          </button>

          {/* Desktop Toggle Button ALWAYS VISIBLE (YouTube-style: next to logo) */}
          {onToggleDesktopSidebar && (
            <button
              type="button"
              onClick={onToggleDesktopSidebar}
              aria-label={isDesktopSidebarOpen ? 'Colapsar menú lateral' : 'Expandir menú lateral'}
              className="hidden md:flex w-9 h-9 rounded-xl bg-dc-sidebar-btn hover:bg-dc-sidebar-btn-hover text-white items-center justify-center border border-dc-sidebar-border shadow-sm transition-all active:scale-95 group focus:outline-hidden cursor-pointer shrink-0"
              title={isDesktopSidebarOpen ? 'Colapsar menú lateral (Ctrl+B)' : 'Expandir menú lateral (Ctrl+B)'}
            >
              <Menu className="w-4 h-4 text-white group-hover:scale-110 transition-transform" />
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <DulcineaLogoIcon size={34} className="rounded-xl shadow-xs shrink-0" />
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-lg text-dc-accent tracking-tight leading-none truncate font-serif">
                {displayName}
              </span>
              <span className="text-[10px] text-dc-ink-muted font-semibold tracking-wide uppercase leading-tight mt-0.5 truncate hidden sm:block">
                {business.tagline || 'Taller de Masas & Obrador'}
              </span>
            </div>
          </div>

          <span className="hidden sm:inline-block ml-1 font-mono text-[11px] text-dc-ink-muted uppercase tracking-wider bg-dc-elevated px-2 py-0.5 rounded-md border border-dc-border">
            {meta.shortTag}
          </span>
        </div>

        {/* Center / Desktop Subtitle */}
        <div className="hidden xl:block text-xs text-dc-ink-muted truncate max-w-md text-center">
          {meta.subtitle}
        </div>

        {/* Right: Theme Toggle, Notifications, Backup & Profile Avatar */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Light / Dark Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-dc-border text-dc-accent bg-dc-card hover:bg-dc-hover transition-all active:scale-95 cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notification Button */}
          <button
            type="button"
            onClick={onNavigateToInventory}
            aria-label="Notificaciones y alertas de horneado"
            title={
              lowStockCount > 0
                ? `${lowStockCount} insumo(s) bajo stock mínimo`
                : 'Inventario al día'
            }
            className="relative w-10 h-10 flex items-center justify-center rounded-full text-dc-ink-muted hover:text-dc-ink hover:bg-dc-hover transition-colors cursor-pointer"
          >
            {lowStockCount > 0 ? (
              <AlertTriangle className="w-5 h-5 text-dc-danger-text" />
            ) : (
              <Bell className="w-5 h-5" />
            )}
            {lowStockCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-dc-brand-soft ring-2 ring-dc-surface" />
            )}
          </button>

          {/* Desktop Backup Shortcut */}
          <button
            type="button"
            onClick={onOpenBackup}
            title="Respaldar o Restaurar Datos"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dc-border text-xs font-semibold text-dc-ink-muted bg-dc-card hover:bg-dc-hover transition-all cursor-pointer font-mono"
          >
            <DatabaseBackup className="w-3.5 h-3.5 text-dc-accent" />
            <span>Respaldo</span>
          </button>

          {/* Desktop Settings Shortcut */}
          <button
            type="button"
            onClick={onOpenSettings}
            title="Ajustes del Negocio"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-dc-brand hover:bg-dc-brand-hover text-white text-xs font-bold transition-all shadow-xs cursor-pointer font-mono"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Ajustes</span>
          </button>

          {/* Profile Avatar Button (Opens Business Settings) */}
          <button
            type="button"
            onClick={onOpenSettings}
            title={`Perfil de ${business.ownerName || 'Pastelera'} - Configuración`}
            className="p-0.5 rounded-full ring-2 ring-[#E8D2B5]/60 hover:ring-dc-brand transition-all cursor-pointer active:scale-95 shrink-0"
          >
            {avatarError ? (
              <div className="w-8 h-8 rounded-full bg-dc-brand text-[#FAF5EE] font-bold text-xs flex items-center justify-center font-serif">
                {ownerInitials}
              </div>
            ) : (
              <img
                src={AVATAR_IMG}
                alt={business.ownerName || 'Perfil'}
                className="w-8 h-8 rounded-full object-cover"
                onError={() => setAvatarError(true)}
              />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
