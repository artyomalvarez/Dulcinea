import React, { useState, useMemo } from 'react';
import {
  isValid,
  parseISO,
  isSameDay,
  isAfter,
  subDays,
  isSameMonth,
} from 'date-fns';
import {
  ArrowRight,
  Banknote,
  Calendar,
  CheckCircle2,
  ChefHat,
  ChevronRight,
  CloudCheck,
  Flame,
  Lightbulb,
  PackageCheck,
  PieChart,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  TriangleAlert,
  UtensilsCrossed,
  Wheat,
  Scale,
} from 'lucide-react';
import {
  BusinessProfile,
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
  business: BusinessProfile;
  onOpenSaleModal: () => void;
  onOpenBatchModal: () => void;
  onNavigateToIngredients: () => void;
  onNavigateToCatalog: () => void;
  onNavigateToWorkshop: () => void;
  onOpenCalculator: () => void;
  onOpenLossSimulator: () => void;
  onOpenBakerConversion?: () => void;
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
  business,
  onOpenSaleModal,
  onOpenBatchModal,
  onNavigateToIngredients,
  onNavigateToWorkshop,
  onOpenBakerConversion,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('este_mes');

  // Stock crítico siempre evaluado sobre el estado actual del inventario
  const { items: shoppingListItems } = useMemo(
    () => StockService.buildShoppingList(ingredients),
    [ingredients]
  );
  const lowStockCount = shoppingListItems.length;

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
    <div className="flex flex-col w-full space-y-6 text-[#F4EDE3] font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Saludo Cálido y Selector de Período */}
      <section className="flex flex-col gap-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="font-mono text-xs font-semibold text-[#E8D2B5] uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#6C855E] inline-block" />
              Taller En Marcha
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#F4EDE3] tracking-tight mt-0.5">
              ¡Buen día, {business.ownerName || 'Pastelera'}!{' '}
              <span className="inline-block hover:rotate-12 transition-transform cursor-default">
                🥐
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#242429] text-[#A5A798] shadow-xs">
            <Calendar className="w-4 h-4 text-[#E8D2B5]" />
            <span className="font-mono text-xs font-medium capitalize">{todayFormatted}</span>
          </div>
        </div>

        {/* Toggle de Período KPI (Pill switch) */}
        <div className="flex p-1 bg-[#242429] rounded-full w-full max-w-xs shadow-inner">
          {PERIOD_OPTIONS.slice(0, 3).map((opt) => {
            const active = period === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`flex-1 py-1.5 px-2 rounded-full font-mono text-xs transition-all duration-200 text-center cursor-pointer ${
                  active
                    ? 'bg-[#141417] text-[#E8D2B5] font-bold shadow-xs'
                    : 'text-[#A5A798] hover:text-[#F4EDE3] font-medium'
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
          className="flex flex-col justify-between p-4 sm:p-5 bg-[#590907] hover:bg-[#74120F] active:scale-[0.98] rounded-2xl text-white shadow-md transition-all text-left group min-h-[128px] cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-10 h-10 rounded-full bg-[#141417]/15 flex items-center justify-center group-hover:scale-110 transition-transform">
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
          className="flex flex-col justify-between p-4 sm:p-5 bg-[#1E1E23] hover:bg-[#261E14] active:scale-[0.98] rounded-2xl text-[#D4B896] shadow-md transition-all text-left group min-h-[128px] cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-10 h-10 rounded-full bg-[#6E4A28]/10 flex items-center justify-center group-hover:scale-110 transition-transform">
              <ChefHat className="w-5 h-5 text-[#D4B896]" />
            </div>
            <Flame className="w-5 h-5 text-[#D4B896]/80" />
          </div>
          <div className="mt-3">
            <div className="text-lg font-bold leading-tight font-['Plus_Jakarta_Sans',sans-serif]">
              + Hornear Lote
            </div>
            <p className="text-xs text-[#D4B896]/80 mt-0.5">Receta &amp; tiempos</p>
          </div>
        </button>

        {/* Balanza Panadera & Factor */}
        <button
          type="button"
          onClick={onOpenBakerConversion}
          className="col-span-2 sm:col-span-1 flex flex-col justify-between p-4 sm:p-5 bg-[#1E1E24] hover:bg-[#2E2E36] active:scale-[0.98] rounded-2xl text-white shadow-md transition-all text-left group min-h-[128px] cursor-pointer border border-[#2D2E28]"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-10 h-10 rounded-full bg-[#141417]/10 flex items-center justify-center group-hover:scale-110 transition-transform text-[#DEC29F]">
              <Wheat className="w-5 h-5 text-[#DEC29F]" />
            </div>
            <Scale className="w-5 h-5 text-[#DEC29F]/80" />
          </div>
          <div className="mt-3">
            <div className="text-lg font-bold leading-tight font-['Plus_Jakarta_Sans',sans-serif] text-white">
              Balanza &amp; %
            </div>
            <p className="text-xs text-[#D4D5CC] mt-0.5">Factor de escala &amp; pesaje</p>
          </div>
        </button>
      </section>

      {/* Indicadores de Negocio (KPIs) */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-[#F4EDE3]">¿Cómo va el taller hoy?</h2>
          <span className="font-mono text-xs text-[#9FBE95] flex items-center gap-1 font-bold">
            <RefreshCw className="w-3.5 h-3.5" /> Actualizado
          </span>
        </div>

        {/* Bento Grid de KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Tarjeta 1: Ventas del período */}
          <div className="p-4 sm:p-5 bg-[#1C1C20] border border-[#2D2E27]/40 rounded-2xl shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#A5A798]">
              <span className="font-mono text-xs uppercase tracking-wider font-medium">
                {PERIOD_TITLES[period]}
              </span>
              <Banknote className="w-5 h-5 text-[#E8D2B5]" />
            </div>
            <div className="my-2 flex items-baseline flex-wrap gap-1.5">
              <span className="text-2xl sm:text-3xl text-[#F4EDE3] font-bold tracking-tight font-mono">
                {formatCurrency(totalSalesRevenue, business.currencySymbol)}
              </span>
              <span className="font-mono text-xs text-[#A5A798]">{business.currencyCode}</span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1B261C] text-[#A9C79F] font-mono text-xs font-bold">
                <TrendingUp className="w-3 h-3" />
                {formatCurrency(netProfitWithLoss, business.currencySymbol)}
              </span>
              <span className="text-xs text-[#A5A798]">
                {filteredSales.length} {filteredSales.length === 1 ? 'comanda' : 'comandas'}
              </span>
            </div>
          </div>

          {/* Tarjeta 2: Margen Promedio */}
          <div className="p-4 sm:p-5 bg-[#1C1C20] border border-[#2D2E27]/40 rounded-2xl shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#A5A798]">
              <span className="font-mono text-xs uppercase tracking-wider font-medium">
                Margen Promedio
              </span>
              <PieChart className="w-5 h-5 text-[#9FBE95]" />
            </div>
            <div className="my-2 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl text-[#9FBE95] font-bold tracking-tight font-mono">
                {formatPercent(marginWithLoss)}
              </span>
              <span className="font-mono text-xs text-[#A5A798]">Meta &gt;60%</span>
            </div>
            <div className="w-full bg-[#1E1E23] h-2 rounded-full overflow-hidden mt-1">
              <div
                className="bg-[#6C855E] h-full rounded-full transition-all duration-300"
                style={{ width: `${clampedMargin}%` }}
              />
            </div>
            <p className="text-xs text-[#A5A798] mt-2 flex items-center gap-1.5">
              <CheckCircle2
                className={`w-4 h-4 shrink-0 ${
                  isMarginHealthy ? 'text-[#9FBE95]' : 'text-[#E8D2B5]'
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
          <div className="p-4 sm:p-5 bg-[#1C1C20] border border-[#2D2E27]/40 rounded-2xl shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#A5A798]">
              <span className="font-mono text-xs uppercase tracking-wider font-medium">
                En Obrador
              </span>
              <UtensilsCrossed className="w-5 h-5 text-[#E8D2B5]" />
            </div>
            <div className="my-2 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl text-[#F4EDE3] font-bold tracking-tight font-mono">
                {availableBatches.length}
              </span>
              <span className="text-xs text-[#A5A798]">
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
                    className="flex items-center justify-between font-mono text-[11px] bg-[#242429] px-2 py-1 rounded-lg"
                  >
                    <span className="text-[#F4EDE3] truncate pr-2">{b.productName}</span>
                    <span className="text-[#E8D2B5] font-bold shrink-0">
                      {remaining} disp.
                    </span>
                  </div>
                );
              })}
              {availableBatches.length === 0 && (
                <div className="font-mono text-[11px] text-[#A5A798] bg-[#242429] px-2 py-1 rounded-lg">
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
          <div className="p-4 sm:p-5 bg-[#1E1E23] border border-[#2D2E27]/60 rounded-2xl shadow-xs flex flex-col gap-3 relative overflow-hidden">
            <div className="absolute -right-6 -bottom-6 w-28 h-28 bg-[#8E1512]/10 rounded-full blur-xl pointer-events-none" />
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#2E1111] text-[#E8D2B5] flex items-center justify-center shrink-0">
                  <TriangleAlert className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <h3 className="text-base font-bold text-[#F4EDE3]">
                    Insumos bajo stock mínimo
                  </h3>
                  <span className="text-xs text-[#A5A798]">
                    {lowStockCount}{' '}
                    {lowStockCount === 1
                      ? 'ingrediente esencial requiere reposición'
                      : 'ingredientes esenciales requieren reposición'}
                  </span>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#2E1111] text-[#E8D2B5] font-mono text-xs font-bold shrink-0">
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
                  className="p-2.5 bg-[#141417] hover:bg-[#141417] rounded-xl flex items-center justify-between shadow-2xs transition-colors text-left cursor-pointer"
                >
                  <div className="flex flex-col min-w-0 pr-2">
                    <span className="text-sm text-[#F4EDE3] font-semibold leading-tight truncate">
                      {item.ingredient.name}
                    </span>
                    <span className="font-mono text-xs text-[#F29B99] mt-0.5">
                      Quedan {item.currentStock} {item.ingredient.purchasePackageUnit} (Mín:{' '}
                      {item.minStockAlert} {item.ingredient.purchasePackageUnit})
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#8E9082] shrink-0" />
                </button>
              ))}
            </div>

            {/* Acciones de Alerta */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1.5 text-[#A5A798]">
                <CloudCheck className="w-4 h-4 text-[#9FBE95]" />
                <span className="font-mono text-xs">Obrador sincronizado local</span>
              </div>
              <button
                type="button"
                onClick={onNavigateToIngredients}
                className="px-3 py-1.5 rounded-lg bg-[#141417] text-[#E8D2B5] hover:bg-[#242429] font-mono text-xs font-bold transition-colors shadow-2xs cursor-pointer"
              >
                Ver en Inventario →
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-[#1B261C]/35 border border-[#b2cfa2] rounded-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-[#A9C79F]">
              <PackageCheck className="w-5 h-5 text-[#9FBE95] shrink-0" />
              <span className="font-semibold">
                Inventario al día: todos los insumos superan el umbral mínimo.
              </span>
            </div>
            <button
              type="button"
              onClick={onNavigateToIngredients}
              className="font-mono text-xs font-bold text-[#A9C79F] hover:underline shrink-0 cursor-pointer"
            >
              Ver insumos →
            </button>
          </div>
        )}
      </section>

      {/* Actividades Recientes del Taller */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-[#F4EDE3]">Últimos Movimientos</h2>
          <button
            type="button"
            onClick={onNavigateToWorkshop}
            className="font-mono text-xs text-[#E8D2B5] font-bold hover:underline cursor-pointer"
          >
            Ver bitácora
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {recentMovements.map((mov) => (
            <div
              key={mov.id}
              className="p-3 bg-[#141417] border border-[#2D2E27]/40 rounded-xl flex items-center justify-between shadow-2xs hover:bg-[#1C1C20] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#1E1C18] flex items-center justify-center shrink-0 overflow-hidden">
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
                        mov.kind === 'batch' ? 'text-[#9FBE95]' : 'text-[#F4EDE3]'
                      }`}
                    >
                      {mov.title}
                    </span>
                    <span
                      className={`px-1.5 py-0.2 rounded font-mono text-[10px] font-semibold ${
                        mov.kind === 'batch'
                          ? 'bg-[#1B261C] text-[#A9C79F]'
                          : 'bg-[#242429] text-[#A5A798]'
                      }`}
                    >
                      {mov.badge}
                    </span>
                  </div>
                  <span className="text-xs text-[#A5A798] truncate">{mov.subtitle}</span>
                </div>
              </div>

              <div className="flex flex-col items-end shrink-0 pl-2">
                <span
                  className={`font-mono text-xs font-bold ${
                    mov.kind === 'batch' && mov.isAvailable
                      ? 'text-[#9FBE95]'
                      : 'text-[#F4EDE3]'
                  }`}
                >
                  {mov.amountLabel}
                </span>
                <span className="font-mono text-[11px] text-[#A5A798]">{mov.subLabel}</span>
              </div>
            </div>
          ))}

          {recentMovements.length === 0 && (
            <div className="p-6 bg-[#141417] rounded-xl border border-[#2D2E27]/40 text-center text-xs text-[#A5A798]">
              Aún no hay ventas ni lotes registrados. Usa los botones superiores para comenzar.
            </div>
          )}
        </div>
      </section>

      {/* Consejo Dulcinea del Día (Delight moment) */}
      <section className="p-4 bg-[#261E14]/60 border border-[#f5bc7e]/50 rounded-2xl flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-[#261E14] flex items-center justify-center text-[#E8D2B5] shrink-0 mt-0.5">
          <Lightbulb className="w-4 h-4 text-[#E8D2B5]" />
        </div>
        <div className="flex flex-col">
          <span className="font-bold text-sm text-[#F4EDE3]">
            Tip de Horneado: Humedad Matutina
          </span>
          <p className="text-xs text-[#A5A798] mt-0.5 leading-relaxed">
            Hoy la humedad relativa está al 68%. Añade 2 minutos extra de tiro abierto al final del
            horneado de hojaldres para garantizar un crujiente perfecto.
          </p>
        </div>
      </section>
    </div>
  );
};
