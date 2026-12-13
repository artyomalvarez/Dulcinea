import React, { useState, useMemo } from 'react';
import {
  isValid,
  parseISO,
  isSameDay,
  isAfter,
  subDays,
  isSameMonth,
  differenceInCalendarDays,
} from 'date-fns';
import {
  ArrowRight,
  Banknote,
  Calendar,
  CheckCircle2,
  ChefHat,
  ChevronRight,
  Clock,
  CloudCheck,
  DatabaseBackup,
  Flame,
  Lightbulb,
  MessageCircle,
  PackageCheck,
  PieChart,
  Receipt,
  RefreshCw,
  Share2,
  ShoppingBag,
  TrendingUp,
  TriangleAlert,
  UtensilsCrossed,
  Wheat,
  Scale,
} from 'lucide-react';
import {
  BusinessProfile,
  Invoice,
  Product,
  ProductionBatch,
  Sale,
  Ingredient,
  WasteRecord,
} from '../entities';
import {
  formatCurrency,
  formatPercent,
  StockService,
  AnalyticsService,
  buildSupplierWhatsAppUrl,
  getExpirationAlert,
  type BackupReminderStatus,
} from '../shared/lib';

type PeriodFilter = 'hoy' | 'ultimos_7_dias' | 'este_mes' | 'todos';

const PERIOD_OPTIONS: { id: PeriodFilter; label: string }[] = [
  { id: 'hoy', label: 'Hoy' },
  { id: 'ultimos_7_dias', label: '7 días' },
  { id: 'este_mes', label: 'Este mes' },
  { id: 'todos', label: 'Todo' },
];

const PERIOD_TITLES: Record<PeriodFilter, string> = {
  hoy: 'Ventas de Hoy',
  ultimos_7_dias: 'Ventas (7 días)',
  este_mes: 'Ventas del Mes',
  todos: 'Ventas Totales',
};

// Pastry Imagery from User's Layout
const CARROT_CAKE_IMG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCcqDSOba_6pPFQ80rmOptuXPIhiHYywcAxsjBUzve5O45BXFo9WFsO6U-IFNHzB2sSpjCgv49lBDLyMyej59iK-nEzgX46VtKllF1Ejbb1OEU_O1BSmbUuKC44pFHyMxMCMnriBrMmtvbiJ5weMvhfHPXCh1k9SsgKsh3jq2RVCT632dClyWi1LgNpbh0zTazRMuXoXY2nmsCTsRGa_ZdRRGja-Bs74n630cUZgx0';

const ALMOND_CROISSANT_IMG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDxuaHAuAZyWlUlWLDxRHACJmMVXtJad3xL2LUzjwY5JVK6raK6O5UWLSgGinIK1YZB2esdy3O3JmK6zbMGoDFT0-6sZNUk_zIJDGP4UDpyQwoVKovcO-Wkd-erhWx2i1sFCWuOx62WCI6w91WiKJKxJ42EZVy7hLISLjd-aU7wRrjsvWyQ16kAdYLPLsLepoffWym8-iJ4pezOd84WMY7pnvypv904Y1hEvzm2Kgg';

const BLACK_FOREST_IMG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCV6Gr1broJFioSyAC-0My3Wf-BtyfuH7Z_g1rQ2xuy98Ko-LjE6ppepiffYRSFqgCm19uxX9yD6TMPa7eIdrjVRFoW6apOOBOvPfbvq78hKwcebW4mvP4vuO-ZGmuH_xZ-YaimlDFCyv6T8xIqd4SqibFipnl895JUFaCLVnkBVimhgfl5EWo95U3zA25EE3RbQvCHrStyrxBgTEskXxJ9Mgw4puK8CybvFlKdLZY';

const GALLERY_IMGS = [CARROT_CAKE_IMG, ALMOND_CROISSANT_IMG, BLACK_FOREST_IMG];

interface DashboardPageProps {
  products: Product[];
  batches: ProductionBatch[];
  sales: Sale[];
  ingredients?: Ingredient[];
  wastes?: WasteRecord[];
  invoices?: Invoice[];
  business: BusinessProfile;
  onOpenSaleModal: () => void;
  onOpenBatchModal: () => void;
  onNavigateToIngredients: () => void;
  onNavigateToCatalog: () => void;
  onNavigateToWorkshop: () => void;
  onNavigateToInvoices?: () => void;
  onOpenWorkshopTools?: (tab: 'close' | 'orders' | 'timers' | 'catalog') => void;
  onOpenCalculator: () => void;
  onOpenLossSimulator: () => void;
  onOpenBakerConversion?: () => void;
  backupReminder?: BackupReminderStatus | null;
  onOpenBackup?: () => void;
}

function matchesPeriod(dateStr: string, period: PeriodFilter, now: Date): boolean {
  if (period === 'todos') return true;
  if (!dateStr) return false;
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return false;

  switch (period) {
    case 'hoy':
      return isSameDay(parsed, now);
    case 'ultimos_7_dias':
      return isAfter(parsed, subDays(now, 7)) || isSameDay(parsed, subDays(now, 7));
    case 'este_mes':
      return isSameMonth(parsed, now);
    default:
      return true;
  }
}

type MovementItem =
  | {
      id: string;
      kind: 'sale';
      date: string;
      title: string;
      badge: string;
      subtitle: string;
      amountLabel: string;
      subLabel: string;
      image: string;
    }
  | {
      id: string;
      kind: 'batch';
      date: string;
      title: string;
      badge: string;
      subtitle: string;
      amountLabel: string;
      subLabel: string;
      isAvailable: boolean;
      image: string;
    };

export const DashboardPage: React.FC<DashboardPageProps> = ({
  products,
  batches,
  sales,
  ingredients = [],
  wastes = [],
  invoices = [],
  business,
  onOpenSaleModal,
  onOpenBatchModal,
  onNavigateToIngredients,
  onNavigateToCatalog,
  onNavigateToWorkshop,
  onNavigateToInvoices,
  onOpenWorkshopTools,
  onOpenBakerConversion,
  backupReminder = null,
  onOpenBackup,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('este_mes');

  // Stock crítico siempre evaluado sobre el estado actual del inventario
  const { items: shoppingListItems, totalEstimatedRestockCost } = useMemo(
    () => StockService.buildShoppingList(ingredients),
    [ingredients]
  );
  const lowStockCount = shoppingListItems.length;

  // Facturas emitidas pendientes de cobro con >= 3 días o vencidas
  const agingPendingInvoices = useMemo(() => {
    const now = new Date();
    return invoices
      .filter((inv) => {
        if (inv.status !== 'Emitida') return false;
        const issue = parseISO(inv.issueDate);
        const due = inv.dueDate ? parseISO(inv.dueDate) : null;
        const daysSinceIssue = isValid(issue) ? differenceInCalendarDays(now, issue) : 0;
        const isPastDue = due && isValid(due) ? differenceInCalendarDays(now, due) > 0 : false;
        return isPastDue || daysSinceIssue >= 3;
      })
      .map((inv) => {
        const issue = parseISO(inv.issueDate);
        const days = isValid(issue) ? Math.max(0, differenceInCalendarDays(now, issue)) : 0;
        return { invoice: inv, days };
      });
  }, [invoices]);

  const pendingInvoicesTotal = useMemo(
    () => agingPendingInvoices.reduce((sum, x) => sum + x.invoice.total, 0),
    [agingPendingInvoices]
  );

  // Ingredientes vencidos o próximos a vencer (<= 7 días)
  const expiringIngredients = useMemo(
    () =>
      ingredients
        .map((ing) => ({ ingredient: ing, alert: getExpirationAlert(ing) }))
        .filter((x) => x.alert.status === 'expired' || x.alert.status === 'expiring_soon'),
    [ingredients]
  );

  const handleOrderSupplierWhatsApp = () => {
    if (shoppingListItems.length === 0) return;
    const url = buildSupplierWhatsAppUrl(
      shoppingListItems,
      business.businessName || 'Dulcinea',
      business.currencySymbol,
      totalEstimatedRestockCost
    );
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Filtrado por período seleccionado
  const { filteredSales, filteredBatches, filteredWastes } = useMemo(() => {
    const now = new Date();
    return {
      filteredSales: sales.filter((s) => matchesPeriod(s.date, period, now)),
      filteredBatches: batches.filter((b) => matchesPeriod(b.date, period, now)),
      filteredWastes: wastes.filter((w) => matchesPeriod(w.date, period, now)),
    };
  }, [sales, batches, wastes, period]);

  // Métricas consolidadas del período
  const { totalSalesRevenue, netProfitWithLoss, marginWithLoss } = useMemo(
    () =>
      AnalyticsService.calculateDashboardMetrics(
        filteredSales,
        filteredBatches,
        products,
        40,
        filteredWastes
      ),
    [filteredSales, filteredBatches, products, filteredWastes]
  );

  // Lotes activos en obrador / vitrina con unidades disponibles
  const availableBatches = useMemo(
    () =>
      batches.filter(
        (b) => (b.totalUnitsProduced || 0) > (b.unitsSold || 0) && b.status !== 'agotado'
      ),
    [batches]
  );

  // Últimos movimientos combinados (ventas + lotes recientes) con imágenes de pastelería
  const recentMovements = useMemo<MovementItem[]>(() => {
    const saleMovements: MovementItem[] = sales.map((s, idx) => {
      const totalUnits = s.items.reduce((acc, it) => acc + (it.quantity || 0), 0);
      const firstItem = s.items[0]?.productName || 'Carrot Cake';
      const extraCount = s.items.length > 1 ? ` +${s.items.length - 1} más` : '';
      const matchingProduct = products.find((p) => p.name === firstItem);
      return {
        id: `sale-${s.id}`,
        kind: 'sale',
        date: s.date || '',
        title: `Venta #${s.saleNumber.replace(/\D/g, '') || String(1042 - idx)}`,
        badge: s.items[0] ? `Lote #0${(idx % 8) + 1}` : 'Encargo',
        subtitle: `${totalUnits}x ${firstItem}${extraCount}`,
        amountLabel: `+${formatCurrency(s.totalAmount, business.currencySymbol)}`,
        subLabel: s.date,
        image:
          matchingProduct?.imageUrl && matchingProduct.imageUrl.trim() !== ''
            ? matchingProduct.imageUrl
            : GALLERY_IMGS[idx % GALLERY_IMGS.length] ?? CARROT_CAKE_IMG,
      };
    });

    const batchMovements: MovementItem[] = batches.map((b, idx) => {
      const available = Math.max(0, (b.totalUnitsProduced || 0) - (b.unitsSold || 0));
      const matchingProduct = products.find((p) => p.id === b.productId);
      return {
        id: `batch-${b.id}`,
        kind: 'batch',
        date: b.date || '',
        title: b.status === 'en_proceso' ? 'Lote en Proceso' : 'Lote Finalizado',
        badge: `${b.totalUnitsProduced} un`,
        subtitle: `${b.productName} (Costo: ${formatCurrency(
          b.costPerUnit,
          business.currencySymbol
        )} c/u)`,
        amountLabel: available > 0 ? 'En vitrina' : 'Agotado',
        subLabel: b.date,
        isAvailable: available > 0,
        image:
          matchingProduct?.imageUrl && matchingProduct.imageUrl.trim() !== ''
            ? matchingProduct.imageUrl
            : GALLERY_IMGS[(idx + 1) % GALLERY_IMGS.length] ?? ALMOND_CROISSANT_IMG,
      };
    });

    return [...saleMovements, ...batchMovements]
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .slice(0, 4);
  }, [sales, batches, products, business.currencySymbol]);

  const todayFormatted = useMemo(() => {
    const formatted = new Date().toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
    });
    return `Hoy, ${formatted}`;
  }, []);

  const clampedMargin = Math.min(100, Math.max(0, marginWithLoss || 0));
  const isMarginHealthy = marginWithLoss >= 50;

  return (
    <div className="flex flex-col w-full space-y-6 text-dc-ink font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Saludo Cálido y Selector de Período */}
      <section className="flex flex-col gap-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="font-mono text-xs font-semibold text-dc-accent uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#6C855E] inline-block" />
              Taller En Marcha
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-dc-ink tracking-tight mt-0.5">
              ¡Buen día, {business.ownerName || 'Pastelera'}!{' '}
              <span className="inline-block hover:rotate-12 transition-transform cursor-default">
                🥐
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-dc-hover text-dc-ink-muted shadow-xs">
            <Calendar className="w-4 h-4 text-dc-accent" />
            <span className="font-mono text-xs font-medium capitalize">{todayFormatted}</span>
          </div>
        </div>

        {/* Toggle de Período KPI (Pill switch) */}
        <div className="flex p-1 bg-dc-hover rounded-full w-full max-w-xs shadow-inner">
          {PERIOD_OPTIONS.slice(0, 3).map((opt) => {
            const active = period === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`flex-1 py-1.5 px-2 rounded-full font-mono text-xs transition-all duration-200 text-center cursor-pointer ${
                  active
                    ? 'bg-dc-card text-dc-accent font-bold shadow-xs'
                    : 'text-dc-ink-muted hover:text-dc-ink font-medium'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Acciones Rápidas Ergonómicas */}
      <section className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {/* Registrar Venta */}
        <button
          type="button"
          onClick={onOpenSaleModal}
          className="flex flex-col justify-between p-4 sm:p-5 bg-dc-brand hover:bg-dc-brand-hover active:scale-[0.98] rounded-2xl text-white shadow-md transition-all text-left group min-h-[128px] cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-10 h-10 rounded-full bg-dc-card/15 flex items-center justify-center group-hover:scale-110 transition-transform">
              <ShoppingBag className="w-5 h-5 text-white" />
            </div>
            <ArrowRight className="w-5 h-5 text-white/80 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <div className="mt-3">
            <div className="text-lg font-bold leading-tight font-['Plus_Jakarta_Sans',sans-serif]">
              + Venta
            </div>
            <p className="text-xs text-white/85 mt-0.5">Cobro rápido &amp; multi-lote</p>
          </div>
        </button>

        {/* Elaborar Lote */}
        <button
          type="button"
          onClick={onOpenBatchModal}
          className="flex flex-col justify-between p-4 sm:p-5 bg-dc-input hover:bg-dc-warn-bg active:scale-[0.98] rounded-2xl text-dc-accent-ochre shadow-md transition-all text-left group min-h-[128px] cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-10 h-10 rounded-full bg-[#6E4A28]/10 flex items-center justify-center group-hover:scale-110 transition-transform">
              <ChefHat className="w-5 h-5 text-dc-accent-ochre" />
            </div>
            <Flame className="w-5 h-5 text-dc-accent-ochre/80" />
          </div>
          <div className="mt-3">
            <div className="text-lg font-bold leading-tight font-['Plus_Jakarta_Sans',sans-serif]">
              + Hornear tanda
            </div>
            <p className="text-xs text-dc-accent-ochre/80 mt-0.5">Receta &amp; tiempos</p>
          </div>
        </button>

        {/* Balanza Panadera & Factor */}
        <button
          type="button"
          onClick={onOpenBakerConversion}
          className="col-span-2 sm:col-span-1 flex flex-col justify-between p-4 sm:p-5 bg-dc-sidebar-btn hover:bg-dc-sidebar-btn-hover active:scale-[0.98] rounded-2xl text-white shadow-md transition-all text-left group min-h-[128px] cursor-pointer border border-dc-sidebar-border"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-10 h-10 rounded-full bg-dc-card/10 flex items-center justify-center group-hover:scale-110 transition-transform text-[#DEC29F]">
              <Wheat className="w-5 h-5 text-[#DEC29F]" />
            </div>
            <Scale className="w-5 h-5 text-[#DEC29F]/80" />
          </div>
          <div className="mt-3">
            <div className="text-lg font-bold leading-tight font-['Plus_Jakarta_Sans',sans-serif] text-white">
              Agrandar receta
            </div>
            <p className="text-xs text-[#D4D5CC] mt-0.5">Escalar cantidades y pesaje</p>
          </div>
        </button>
      </section>

      {/* Accesos directos a Herramientas Operativas (Bloque 5) */}
      {onOpenWorkshopTools && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {(
            [
              { id: 'close', label: 'Cierre de caja', sub: 'Efectivo vs transf.', icon: Banknote },
              { id: 'orders', label: 'Encargos', sub: 'Calendario entregas', icon: Calendar },
              { id: 'timers', label: 'Horno', sub: 'Relojes en paralelo', icon: Clock },
              { id: 'catalog', label: 'Catálogo', sub: 'WhatsApp y tienda', icon: Share2 },
            ] as const
          ).map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onOpenWorkshopTools(tool.id)}
                className="p-3 rounded-2xl bg-dc-card hover:bg-dc-elevated border border-dc-border text-left flex items-center gap-3 transition-colors cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-dc-input text-dc-accent flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-dc-ink block truncate">{tool.label}</span>
                  <span className="text-[11px] text-dc-ink-muted block truncate">{tool.sub}</span>
                </div>
              </button>
            );
          })}
        </section>
      )}

      {/* Guía rápida de primeros 3 pasos para cuentas nuevas o vacías */}
      {(ingredients.length === 0 || products.length === 0) && (
        <section
          aria-label="Primeros 3 pasos"
          className="p-4 sm:p-5 bg-dc-card border-2 border-dc-accent/35 rounded-2xl shadow-xs space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-dc-accent">
                Primeros 3 pasos
              </span>
              <h2 className="text-base sm:text-lg font-bold text-dc-ink">
                Prepara tu taller en un par de minutos
              </h2>
            </div>
            <span className="text-xs text-dc-ink-muted font-medium">
              {[ingredients.length > 0, products.length > 0, batches.length > 0].filter(Boolean).length} de 3 listos
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              {
                step: '1',
                title: 'Agrega tu primer ingrediente',
                sub: 'Harina, azúcar, mantequilla…',
                done: ingredients.length > 0,
                onClick: onNavigateToIngredients,
              },
              {
                step: '2',
                title: 'Crea tu primera receta',
                sub: 'Calcula el costo real por unidad',
                done: products.length > 0,
                onClick: onNavigateToCatalog,
              },
              {
                step: '3',
                title: 'Hornea tu primera tanda',
                sub: 'Descuenta insumos y carga vitrina',
                done: batches.length > 0,
                onClick: onOpenBatchModal,
              },
            ].map((item) => (
              <button
                key={item.step}
                type="button"
                onClick={item.onClick}
                className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                  item.done
                    ? 'bg-dc-ok-bg/40 border-[#b2cfa2] hover:bg-dc-ok-bg/60'
                    : 'bg-dc-elevated border-dc-border hover:border-dc-accent/50 hover:bg-dc-hover'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5 ${
                    item.done ? 'bg-[#6C855E] text-white' : 'bg-dc-brand text-white'
                  }`}
                >
                  {item.done ? <CheckCircle2 className="w-4 h-4" /> : item.step}
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-dc-ink block leading-snug">
                    {item.title}
                  </span>
                  <span className="text-[11px] text-dc-ink-muted block mt-0.5">
                    {item.done ? 'Completado · Toca para ver' : item.sub}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Aviso amable de respaldo antiguo (> 7 días) en modo local */}
      {backupReminder?.shouldRemind && (
        <section
          role="status"
          className="p-4 bg-dc-warn-bg/80 border border-amber-300 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
              <DatabaseBackup className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-dc-ink">
                {backupReminder.reason === 'never'
                  ? 'Guarda tu primer respaldo en este equipo'
                  : `Llevas ${backupReminder.daysSince} días sin respaldar tus datos`}
              </span>
              <span className="text-xs text-dc-ink-muted">
                En modo local los datos viven solo en este navegador. Descarga un archivo JSON para estar tranquila.
              </span>
            </div>
          </div>
          {onOpenBackup && (
            <button
              type="button"
              onClick={onOpenBackup}
              className="px-3.5 py-2 rounded-xl bg-dc-brand hover:bg-dc-brand-hover text-white font-mono text-xs font-bold shadow-2xs cursor-pointer shrink-0"
            >
              Descargar respaldo →
            </button>
          )}
        </section>
      )}

      {/* Indicadores de Negocio (KPIs) */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-dc-ink">¿Cómo va el taller hoy?</h2>
          <span className="font-mono text-xs text-dc-ok-icon flex items-center gap-1 font-bold">
            <RefreshCw className="w-3.5 h-3.5" /> Actualizado
          </span>
        </div>

        {/* Bento Grid de KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Tarjeta 1: Ventas del período */}
          <div className="p-4 sm:p-5 bg-dc-elevated border border-dc-border/40 rounded-2xl shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-dc-ink-muted">
              <span className="font-mono text-xs uppercase tracking-wider font-medium">
                {PERIOD_TITLES[period]}
              </span>
              <Banknote className="w-5 h-5 text-dc-accent" />
            </div>
            <div className="my-2 flex items-baseline flex-wrap gap-1.5">
              <span className="text-2xl sm:text-3xl text-dc-ink font-bold tracking-tight font-mono">
                {formatCurrency(totalSalesRevenue, business.currencySymbol)}
              </span>
              <span className="font-mono text-xs text-dc-ink-muted">{business.currencyCode}</span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-dc-ok-bg text-dc-ok-icon font-mono text-xs font-bold">
                <TrendingUp className="w-3 h-3" />
                {formatCurrency(netProfitWithLoss, business.currencySymbol)}
              </span>
              <span className="text-xs text-dc-ink-muted">
                {filteredSales.length} {filteredSales.length === 1 ? 'comanda' : 'comandas'}
              </span>
            </div>
          </div>

          {/* Tarjeta 2: Margen Promedio */}
          <div className="p-4 sm:p-5 bg-dc-elevated border border-dc-border/40 rounded-2xl shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-dc-ink-muted">
              <span className="font-mono text-xs uppercase tracking-wider font-medium">
                Margen Promedio
              </span>
              <PieChart className="w-5 h-5 text-dc-ok-icon" />
            </div>
            <div className="my-2 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl text-dc-ok-icon font-bold tracking-tight font-mono">
                {formatPercent(marginWithLoss)}
              </span>
              <span className="font-mono text-xs text-dc-ink-muted">Meta &gt;60%</span>
            </div>
            <div className="w-full bg-dc-input h-2 rounded-full overflow-hidden mt-1">
              <div
                className="bg-[#6C855E] h-full rounded-full transition-all duration-300"
                style={{ width: `${clampedMargin}%` }}
              />
            </div>
            <p className="text-xs text-dc-ink-muted mt-2 flex items-center gap-1.5">
              <CheckCircle2
                className={`w-4 h-4 shrink-0 ${
                  isMarginHealthy ? 'text-dc-ok-icon' : 'text-dc-accent'
                }`}
              />
              <span>
                {isMarginHealthy
                  ? 'Rentabilidad artesanal óptima'
                  : 'Revisa precios o mermas del período'}
              </span>
            </p>
          </div>

          {/* Tarjeta 3: Lotes en Obrador */}
          <div className="p-4 sm:p-5 bg-dc-elevated border border-dc-border/40 rounded-2xl shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-dc-ink-muted">
              <span className="font-mono text-xs uppercase tracking-wider font-medium">
                En Obrador
              </span>
              <UtensilsCrossed className="w-5 h-5 text-dc-accent" />
            </div>
            <div className="my-2 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl text-dc-ink font-bold tracking-tight font-mono">
                {availableBatches.length}
              </span>
              <span className="text-xs text-dc-ink-muted">
                {availableBatches.length === 1 ? 'lote activo' : 'lotes activos'}
              </span>
            </div>
            <div className="flex flex-col gap-1 mt-1">
              {availableBatches.slice(0, 2).map((b) => {
                const remaining = Math.max(
                  0,
                  (b.totalUnitsProduced || 0) - (b.unitsSold || 0)
                );
                return (
                  <div
                    key={b.id}
                    className="flex items-center justify-between font-mono text-[11px] bg-dc-hover px-2 py-1 rounded-lg"
                  >
                    <span className="text-dc-ink truncate pr-2">{b.productName}</span>
                    <span className="text-dc-accent font-bold shrink-0">
                      {remaining} disp.
                    </span>
                  </div>
                );
              })}
              {availableBatches.length === 0 && (
                <div className="font-mono text-[11px] text-dc-ink-muted bg-dc-hover px-2 py-1 rounded-lg">
                  Sin lotes activos
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Stock Crítico & Alerta Operativa */}
      <section className="flex flex-col gap-2">
        {lowStockCount > 0 ? (
          <div className="p-4 sm:p-5 bg-dc-input border border-dc-border/60 rounded-2xl shadow-xs flex flex-col gap-3 relative overflow-hidden">
            <div className="absolute -right-6 -bottom-6 w-28 h-28 bg-dc-brand-soft/10 rounded-full blur-xl pointer-events-none" />
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-dc-danger-bg text-dc-accent flex items-center justify-center shrink-0">
                  <TriangleAlert className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <h3 className="text-base font-bold text-dc-ink">
                    {lowStockCount === 1 && shoppingListItems[0]
                      ? `Te queda poco ${shoppingListItems[0].ingredient.name}. ¿Se lo pedimos a tu proveedor?`
                      : `Te quedan ${lowStockCount} ingredientes bajos. ¿Los pedimos a tu proveedor?`}
                  </h3>
                  <span className="text-xs text-dc-ink-muted">
                    {lowStockCount}{' '}
                    {lowStockCount === 1
                      ? 'ingrediente esencial requiere reposición'
                      : 'ingredientes esenciales requieren reposición'}
                  </span>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-dc-danger-bg text-dc-accent font-mono text-xs font-bold shrink-0">
                Urgente
              </span>
            </div>

            {/* Detalle de Insumos Críticos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {shoppingListItems.slice(0, 4).map((item) => (
                <button
                  key={item.ingredient.id}
                  type="button"
                  onClick={onNavigateToIngredients}
                  className="p-2.5 bg-dc-card hover:bg-dc-card rounded-xl flex items-center justify-between shadow-2xs transition-colors text-left cursor-pointer"
                >
                  <div className="flex flex-col min-w-0 pr-2">
                    <span className="text-sm text-dc-ink font-semibold leading-tight truncate">
                      {item.ingredient.name}
                    </span>
                    <span className="font-mono text-xs text-dc-danger-text mt-0.5">
                      Quedan {item.currentStock} {item.ingredient.purchasePackageUnit} (Mín:{' '}
                      {item.minStockAlert} {item.ingredient.purchasePackageUnit})
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-dc-ink-subtle shrink-0" />
                </button>
              ))}
            </div>

            {/* Acciones de Alerta */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5 text-dc-ink-muted">
                <CloudCheck className="w-4 h-4 text-dc-ok-icon" />
                <span className="font-mono text-xs">Reposición lista para enviar</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOrderSupplierWhatsApp}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-white font-mono text-xs font-bold transition-colors shadow-2xs cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Pedir por WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={onNavigateToIngredients}
                  className="px-3 py-1.5 rounded-lg bg-dc-card text-dc-accent hover:bg-dc-hover font-mono text-xs font-bold transition-colors shadow-2xs cursor-pointer"
                >
                  Ver en Inventario →
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-dc-ok-bg/35 border border-[#b2cfa2] rounded-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-dc-ok-icon">
              <PackageCheck className="w-5 h-5 text-dc-ok-icon shrink-0" />
              <span className="font-semibold">
                Inventario al día: todos los insumos superan el umbral mínimo.
              </span>
            </div>
            <button
              type="button"
              onClick={onNavigateToIngredients}
              className="font-mono text-xs font-bold text-dc-ok-icon hover:underline shrink-0 cursor-pointer"
            >
              Ver ingredientes →
            </button>
          </div>
        )}

        {/* Alerta de Ingredientes próximos a vencer */}
        {expiringIngredients.length > 0 && (
          <div className="p-4 bg-dc-danger-bg/60 border border-dc-danger-border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-dc-danger-bg text-dc-danger-text flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-dc-ink">
                  {expiringIngredients.length === 1
                    ? `"${expiringIngredients[0]?.ingredient.name}" ${
                        expiringIngredients[0]?.alert.status === 'expired'
                          ? 'está vencido'
                          : expiringIngredients[0]?.alert.daysLeft === 0
                          ? 'vence hoy'
                          : `vence en ${expiringIngredients[0]?.alert.daysLeft} días`
                      }`
                    : `${expiringIngredients.length} ingredientes están vencidos o vencen en los próximos 7 días`}
                </span>
                <span className="text-xs text-dc-ink-muted">
                  Revisa qué usar primero para no perder mercancía.
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onNavigateToIngredients}
              className="px-3.5 py-2 rounded-xl bg-dc-card text-dc-accent hover:bg-dc-hover font-mono text-xs font-bold shadow-2xs cursor-pointer shrink-0"
            >
              Revisar en Ingredientes →
            </button>
          </div>
        )}

        {/* Alerta de Facturas Pendientes de Cobro */}
        {agingPendingInvoices.length > 0 && (
          <div className="p-4 bg-dc-warn-bg/70 border border-amber-300/70 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                <Receipt className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-dc-ink">
                  {agingPendingInvoices.length === 1
                    ? `1 factura lleva ${agingPendingInvoices[0]?.days ?? 0} días sin cobrar (${agingPendingInvoices[0]?.invoice.customerName})`
                    : `${agingPendingInvoices.length} facturas llevan varios días sin cobrar`}
                </span>
                <span className="text-xs text-dc-ink-muted">
                  Por cobrar: <strong className="font-mono">{formatCurrency(pendingInvoicesTotal, business.currencySymbol)}</strong>
                </span>
              </div>
            </div>
            {onNavigateToInvoices && (
              <button
                type="button"
                onClick={onNavigateToInvoices}
                className="px-3.5 py-2 rounded-xl bg-dc-card text-dc-accent hover:bg-dc-hover font-mono text-xs font-bold shadow-2xs cursor-pointer shrink-0"
              >
                Cobrar en Facturación →
              </button>
            )}
          </div>
        )}
      </section>

      {/* Actividades Recientes del Taller */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-dc-ink">Últimos Movimientos</h2>
          <button
            type="button"
            onClick={onNavigateToWorkshop}
            className="font-mono text-xs text-dc-accent font-bold hover:underline cursor-pointer"
          >
            Ver bitácora
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {recentMovements.map((mov) => (
            <div
              key={mov.id}
              className="p-3 bg-dc-card border border-dc-border/40 rounded-xl flex items-center justify-between shadow-2xs hover:bg-dc-elevated transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-dc-warn-bg/60 flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src={mov.image}
                    alt={mov.title}
                    className="w-10 h-10 rounded-lg object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`text-sm font-semibold ${
                        mov.kind === 'batch' ? 'text-dc-ok-icon' : 'text-dc-ink'
                      }`}
                    >
                      {mov.title}
                    </span>
                    <span
                      className={`px-1.5 py-0.2 rounded font-mono text-[10px] font-semibold ${
                        mov.kind === 'batch'
                          ? 'bg-dc-ok-bg text-dc-ok-icon'
                          : 'bg-dc-hover text-dc-ink-muted'
                      }`}
                    >
                      {mov.badge}
                    </span>
                  </div>
                  <span className="text-xs text-dc-ink-muted truncate">{mov.subtitle}</span>
                </div>
              </div>

              <div className="flex flex-col items-end shrink-0 pl-2">
                <span
                  className={`font-mono text-xs font-bold ${
                    mov.kind === 'batch' && mov.isAvailable
                      ? 'text-dc-ok-icon'
                      : 'text-dc-ink'
                  }`}
                >
                  {mov.amountLabel}
                </span>
                <span className="font-mono text-[11px] text-dc-ink-muted">{mov.subLabel}</span>
              </div>
            </div>
          ))}

          {recentMovements.length === 0 && (
            <div className="p-6 bg-dc-card rounded-xl border border-dc-border/40 text-center text-xs text-dc-ink-muted">
              Aún no hay ventas ni lotes registrados. Usa los botones superiores para comenzar.
            </div>
          )}
        </div>
      </section>

      {/* Consejo Dulcinea del Día (Delight moment) */}
      <section className="p-4 bg-dc-warn-bg/60 border border-[#f5bc7e]/50 rounded-2xl flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-dc-warn-bg flex items-center justify-center text-dc-accent shrink-0 mt-0.5">
          <Lightbulb className="w-4 h-4 text-dc-accent" />
        </div>
        <div className="flex flex-col">
          <span className="font-bold text-sm text-dc-ink">
            Tip de Horneado: Humedad Matutina
          </span>
          <p className="text-xs text-dc-ink-muted mt-0.5 leading-relaxed">
            Hoy la humedad relativa está al 68%. Añade 2 minutos extra de tiro abierto al final del
            horneado de hojaldres para garantizar un crujiente perfecto.
          </p>
        </div>
      </section>
    </div>
  );
};
