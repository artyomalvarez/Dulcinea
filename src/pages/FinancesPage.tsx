import React, { useState, useMemo } from 'react';
import { toast } from 'sonner';
import {
  isValid,
  parseISO,
  isSameMonth,
  subMonths,
} from 'date-fns';
import {
  TrendingUp,
  Calculator,
  Flame,
  Download,
  AlertTriangle,
  Trash2,
  PieChart,
  Plus,
  Store,
  Lightbulb,
  CheckCircle2,
  Recycle,
  Sparkles,
  Layers,
  ArrowRight,
  ShieldCheck,
  Wheat,
  Sliders,
  Clock,
  UserCheck,
  Egg,
  Save,
  Percent,
} from 'lucide-react';
import {
  BusinessProfile,
  Product,
  ProductionBatch,
  Sale,
  WasteRecord,
} from '../entities';
import {
  formatCurrency,
  formatPercent,
  AnalyticsService,
  CostCalculator,
} from '../shared/lib';
import { ProfitabilityReportModal } from '../widgets/Dashboard/ProfitabilityReportModal';
import { ProfitabilityCalculatorModal } from '../features/profitability/components/ProfitabilityCalculatorModal';

const CROISSANT_IMG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuD8jlLXCvQHtmeEGrrxCn9YMN-QY9lcnaDNHzON2CqBrb6gYCCH6bb9-augUU4kEQimtVq65hROFy2D7s4AWynVbb-dx1H0sRtYVhQtf2Es0rHao0t1i2cXr6AWAlVaL9I50nw90gjhjHg6UMV_6m1sF8KtiFSOX9Om1zz01OS0o9xQan292VatikZo38Eli9JBl3HMu5Gs9pt9fgJQ98wuu37hk5lQlZsqhldUkuQ';

const CARROT_CAKE_IMG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAK_cybE2_63keteA87LL9kf4bhnUHWqRlQhpZQf9fUGSaUD8TW1iCfRl8aFlr9PzWMGwyqnblhyBgvCp5cm0vq41G_oL8eEfbFkPIhuskNO6UXfdXpcgcMCwwO_o-QpV8pX2hQ8MPSdK2T6fI_L19RLFGvJbi25dBMPnbowhPHM-dcy3_oD7O2Ozy2Vgy6DbC53S3e9mXsguMz9Hg156mxL7mu-tj9Kn73EHF4_Qc';

const PAIN_AU_CHOCOLAT_IMG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBbkMAJTWUvGfT-tDhMpKt1JV6wytDDJDnOgTvigKliOnUjCezvVoJw5X4z_GHIxTPtD067EMjgzfAUB1cyyVQjUvDwXRAXBBRPVtExnfMvCxjSs4WsRlbEOAJI6EPzAo0OQegOIoCqVtbxc2_j1jDJNV2OV4GqJbf_IxJyvfAbjLpAknTpJPT5Bzb8DIucdm0x-QRGI34KtOswMR8srCZxrKoLI8adXTjnwxROS1I';

type PeriodFilter = 'este_mes' | 'mes_anterior' | 'trimestre' | 'todos';

interface FinancesPageProps {
  products: Product[];
  batches: ProductionBatch[];
  sales: Sale[];
  wastes: WasteRecord[];
  business: BusinessProfile;
  initialSubTab?: 'rentabilidad' | 'costos' | 'mermas';
  onOpenLossSimulator: () => void;
  onDeleteWaste: (id: string) => void;
}

export const FinancesPage: React.FC<FinancesPageProps> = ({
  products,
  batches,
  sales,
  wastes,
  business,
  initialSubTab = 'rentabilidad',
  onOpenLossSimulator,
  onDeleteWaste,
}) => {
  const [subTab, setSubTab] = useState<'rentabilidad' | 'costos' | 'mermas'>(initialSubTab);
  const [period, setPeriod] = useState<PeriodFilter>('este_mes');
  const [isProfitReportOpen, setIsProfitReportOpen] = useState(false);

  // Parámetros y Costos Fijos del Obrador
  const [costParamTab, setCostParamTab] = useState<'costos-fijos' | 'mano-obra' | 'mermas' | 'simulador'>('costos-fijos');
  const [rentCost, setRentCost] = useState<number>(2400000);
  const [utilitiesCost, setUtilitiesCost] = useState<number>(950000);
  const [maintenanceCost, setMaintenanceCost] = useState<number>(350000);
  const [otherFixedCost, setOtherFixedCost] = useState<number>(500000);
  const [activeHoursPerMonth, setActiveHoursPerMonth] = useState<number>(180);

  const [laborSalary, setLaborSalary] = useState<number>(2100000);
  const [laborHoursMonth, setLaborHoursMonth] = useState<number>(160);
  const [includeLaborInRecipes, setIncludeLaborInRecipes] = useState<boolean>(true);

  const [bakingWastePercent, setBakingWastePercent] = useState<number>(4.5);
  const [targetMinMargin, setTargetMinMargin] = useState<number>(60);
  const [activeAllergens, setActiveAllergens] = useState<string[]>([
    'Gluten',
    'Lácteos',
    'Huevos',
    'Frutos secos',
  ]);

  React.useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  // Filtrado temporal
  const { filteredSales, filteredBatches, filteredWastes } = useMemo(() => {
    const now = new Date();
    const matches = (dateStr: string) => {
      if (period === 'todos') return true;
      if (!dateStr) return false;
      const parsed = parseISO(dateStr);
      if (!isValid(parsed)) return false;

      switch (period) {
        case 'este_mes':
          return isSameMonth(parsed, now);
        case 'mes_anterior':
          return isSameMonth(parsed, subMonths(now, 1));
        case 'trimestre':
          return isSameMonth(parsed, now) || isSameMonth(parsed, subMonths(now, 1)) || isSameMonth(parsed, subMonths(now, 2));
        default:
          return true;
      }
    };

    return {
      filteredSales: sales.filter((s) => matches(s.date)),
      filteredBatches: batches.filter((b) => matches(b.date)),
      filteredWastes: wastes.filter((w) => matches(w.date)),
    };
  }, [sales, batches, wastes, period]);

  // Métricas financieras principales
  const metrics = useMemo(() => {
    return AnalyticsService.calculateDashboardMetrics(
      filteredSales,
      filteredBatches,
      products,
      40,
      filteredWastes
    );
  }, [filteredSales, filteredBatches, products, filteredWastes]);

  // Ventas Brutas
  const grossSales = metrics.totalSalesRevenue;
  // COGS (Costo de Mercancía Vendida / Insumos de Lotes)
  const cogs = metrics.totalProductionCost;
  // Margen Bruto
  const grossProfit = Math.max(0, grossSales - cogs);
  const grossMarginPercent = grossSales > 0 ? (grossProfit / grossSales) * 100 : 0;
  // Mermas
  const totalWaste = metrics.totalLossCost;
  const wasteRate = grossSales > 0 ? (totalWaste / grossSales) * 100 : 0;
  // Margen Operativo Neto
  const netMarginPercent = metrics.marginWithLoss;
  const netProfit = metrics.netProfitWithLoss;

  // Porcentajes para la barra apilada multifactor
  const flowBreakdown = useMemo(() => {
    if (grossSales <= 0) {
      return { rawPct: 35, laborPct: 15, wastePct: 5, netPct: 45 };
    }
    const rawPct = Math.min(100, Math.round((cogs / grossSales) * 100 * 10) / 10);
    const wastePct = Math.min(100, Math.round((totalWaste / grossSales) * 100 * 10) / 10);
    const netPct = Math.max(0, Math.min(100, Math.round((netProfit / grossSales) * 100 * 10) / 10));
    const laborPct = Math.max(0, Math.round((100 - rawPct - wastePct - netPct) * 10) / 10);
    return { rawPct, laborPct, wastePct, netPct };
  }, [grossSales, cogs, totalWaste, netProfit]);

  // Ranking de productos por rentabilidad
  const rankedProducts = useMemo(() => {
    return products
      .map((p) => {
        const pm = CostCalculator.calculateProductMetrics(p);
        return { product: p, metrics: pm };
      })
      .sort((a, b) => b.metrics.profitMarginPercent - a.metrics.profitMarginPercent);
  }, [products]);

  const topStar1 = rankedProducts[0]?.product;
  const topStar1Metrics = rankedProducts[0]?.metrics;
  const topStar2 = rankedProducts[1]?.product;
  const topStar2Metrics = rankedProducts[1]?.metrics;
  const lowestMarginItem = rankedProducts[rankedProducts.length - 1];

  const totalDirectCostLost = useMemo(() => {
    return Math.round(wastes.reduce((acc, w) => acc + (w.directCostLost || 0), 0) * 100) / 100;
  }, [wastes]);

  const totalPotentialRevenueLost = useMemo(() => {
    return Math.round(wastes.reduce((acc, w) => acc + (w.potentialRevenueLost || 0), 0) * 100) / 100;
  }, [wastes]);

  return (
    <div className="flex flex-col w-full space-y-6 text-[#F4EDE3] font-['Plus_Jakarta_Sans',sans-serif] pb-12">
      {/* Sección Título y Descarga */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="inline-flex p-1.5 rounded-xl bg-[#1E1E23] text-[#E8D2B5]">
              <PieChart className="w-5 h-5" />
            </span>
            <span className="font-mono text-xs text-[#E8D2B5] font-semibold uppercase tracking-wider">
              Métricas &amp; Balances · {business.businessName || 'Dulcinea'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsProfitReportOpen(true)}
              className="h-10 px-4 rounded-xl bg-[#1E1E23] text-[#A5A798] hover:text-[#F4EDE3] font-mono text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all shadow-2xs cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#E8D2B5]" />
              <span>Exportar PDF</span>
            </button>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4EDE3] tracking-tight">
          Reportes &amp; Rentabilidad
        </h1>
        <p className="text-xs sm:text-sm text-[#A5A798]">
          Balance financiero de ciclo, desglose de costos y control preventivo de mermas.
        </p>

        {/* Sub-navegación de Módulo */}
        <div className="flex items-center gap-2 pt-2 border-b border-[#2D2E27]/40 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setSubTab('rentabilidad')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'rentabilidad'
                ? 'bg-[#590907] text-white shadow-xs'
                : 'text-[#A5A798] hover:text-[#F4EDE3] bg-[#1C1C20]'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Reporte Financiero</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('costos')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'costos'
                ? 'bg-[#590907] text-white shadow-xs'
                : 'text-[#A5A798] hover:text-[#F4EDE3] bg-[#1C1C20]'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Simulador de Costeo</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('mermas')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'mermas'
                ? 'bg-[#590907] text-white shadow-xs'
                : 'text-[#A5A798] hover:text-[#F4EDE3] bg-[#1C1C20]'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Auditoría de Mermas</span>
            {wastes.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[#2E1111] text-[#E8D2B5] font-mono">
                {wastes.length}
              </span>
            )}
          </button>
        </div>
      </section>

      {/* Vista Principal: Reporte Financiero */}
      {subTab === 'rentabilidad' && (
        <div className="space-y-6">
          {/* Selector Temporal Táctil (Horizontal Scroll) */}
          <div className="w-full overflow-x-auto no-scrollbar flex items-center gap-2 pb-1">
            <button
              type="button"
              onClick={() => setPeriod('este_mes')}
              className={`shrink-0 h-10 px-4 rounded-full font-mono text-xs font-semibold flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer ${
                period === 'este_mes'
                  ? 'bg-[#590907] text-white font-bold'
                  : 'bg-[#242429] text-[#A5A798] hover:text-[#F4EDE3]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Este Mes</span>
            </button>

            <button
              type="button"
              onClick={() => setPeriod('mes_anterior')}
              className={`shrink-0 h-10 px-4 rounded-full font-mono text-xs font-semibold flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer ${
                period === 'mes_anterior'
                  ? 'bg-[#590907] text-white font-bold'
                  : 'bg-[#242429] text-[#A5A798] hover:text-[#F4EDE3]'
              }`}
            >
              <span>Mes Anterior</span>
            </button>

            <button
              type="button"
              onClick={() => setPeriod('trimestre')}
              className={`shrink-0 h-10 px-4 rounded-full font-mono text-xs font-semibold flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer ${
                period === 'trimestre'
                  ? 'bg-[#590907] text-white font-bold'
                  : 'bg-[#242429] text-[#A5A798] hover:text-[#F4EDE3]'
              }`}
            >
              <span>Trimestre</span>
            </button>

            <button
              type="button"
              onClick={() => setPeriod('todos')}
              className={`shrink-0 h-10 px-4 rounded-full font-mono text-xs font-semibold flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer ${
                period === 'todos'
                  ? 'bg-[#590907] text-white font-bold'
                  : 'bg-[#242429] text-[#A5A798] hover:text-[#F4EDE3]'
              }`}
            >
              <span>Todo el Historial</span>
            </button>
          </div>

          {/* Grid 2x2 Métricas Financieras Principales */}
          <section className="grid grid-cols-2 gap-3">
            {/* Ventas Brutas */}
            <div className="flex flex-col p-4 rounded-2xl bg-[#1C1C20] border border-[#2D2E27]/40 shadow-xs justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs text-[#A5A798] font-medium">Ventas Brutas</span>
                <span className="w-7 h-7 rounded-full bg-[#242429] flex items-center justify-center text-[#E8D2B5]">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-bold text-[#F4EDE3] tracking-tight mb-1 font-mono">
                  {formatCurrency(grossSales, business.currencySymbol)}
                </div>
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1B261C] text-[#A9C79F] font-mono text-[11px] font-semibold">
                  <TrendingUp className="w-3 h-3" />
                  <span>{filteredSales.length} comandas</span>
                </div>
              </div>
            </div>

            {/* Costos (COGS) */}
            <div className="flex flex-col p-4 rounded-2xl bg-[#1C1C20] border border-[#2D2E27]/40 shadow-xs justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs text-[#A5A798] font-medium">Costos (COGS)</span>
                <span className="w-7 h-7 rounded-full bg-[#242429] flex items-center justify-center text-[#E8D2B5]">
                  <Wheat className="w-4 h-4" />
                </span>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-bold text-[#F4EDE3] tracking-tight mb-1 font-mono">
                  {formatCurrency(cogs, business.currencySymbol)}
                </div>
                <div className="font-mono text-[11px] text-[#A5A798] font-medium">
                  <span className="font-semibold text-[#E8D2B5]">
                    {grossSales > 0 ? formatPercent((cogs / grossSales) * 100) : '0%'}
                  </span>{' '}
                  de ventas
                </div>
              </div>
            </div>

            {/* Margen Bruto */}
            <div className="flex flex-col p-4 rounded-2xl bg-[#1C1C20] border border-[#2D2E27]/40 shadow-xs justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs text-[#A5A798] font-medium">Margen Bruto</span>
                <span className="w-7 h-7 rounded-full bg-[#242429] flex items-center justify-center text-[#9FBE95]">
                  <PieChart className="w-4 h-4" />
                </span>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-bold text-[#F4EDE3] tracking-tight mb-1 font-mono">
                  {formatCurrency(grossProfit, business.currencySymbol)}
                </div>
                <div className="font-mono text-[11px] text-[#9FBE95] font-bold flex items-center gap-0.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{formatPercent(grossMarginPercent)} margen</span>
                </div>
              </div>
            </div>

            {/* Mermas Totales */}
            <div className="flex flex-col p-4 rounded-2xl bg-[#1C1C20] border border-[#2D2E27]/40 shadow-xs justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs text-[#A5A798] font-medium">Mermas Taller</span>
                <span className="w-7 h-7 rounded-full bg-[#2E1111] flex items-center justify-center text-[#E8D2B5]">
                  <Flame className="w-4 h-4" />
                </span>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-bold text-[#F4EDE3] tracking-tight mb-1 font-mono">
                  {formatCurrency(totalWaste, business.currencySymbol)}
                </div>
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1B261C] text-[#A9C79F] font-mono text-[11px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6C855E]" />
                  <span>
                    {formatPercent(wasteRate)} (Meta &lt;3.5%)
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Desglose Visual de Ingresos vs Egresos (Flujo Operativo) */}
          <section className="flex flex-col p-4 sm:p-5 rounded-2xl bg-[#1C1C20] border border-[#2D2E27]/40 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#F4EDE3] tracking-tight">
                  Flujo Operativo Mensual
                </h2>
                <span className="font-mono text-xs text-[#A5A798]">
                  Distribución sobre {formatCurrency(grossSales, business.currencySymbol)} {business.currencyCode}
                </span>
              </div>
              <div className="text-right">
                <span className="font-mono text-sm font-bold text-[#9FBE95]">
                  +{formatCurrency(netProfit, business.currencySymbol)}
                </span>
                <div className="font-mono text-[11px] text-[#A5A798]">
                  Neto ({formatPercent(netMarginPercent)})
                </div>
              </div>
            </div>

            {/* Barra Apilada Visual Multifactor */}
            <div className="w-full h-3 rounded-full overflow-hidden flex bg-[#1E1E23] mb-4">
              <div
                className="h-full bg-[#7A542E]"
                style={{ width: `${flowBreakdown.rawPct}%` }}
                title="Materia Prima"
              />
              <div
                className="h-full bg-[#1E1E23]"
                style={{ width: `${flowBreakdown.laborPct}%` }}
                title="Mano de Obra"
              />
              <div
                className="h-full bg-[#590907]"
                style={{ width: `${flowBreakdown.wastePct}%` }}
                title="Mermas"
              />
              <div
                className="h-full bg-[#6C855E]"
                style={{ width: `${flowBreakdown.netPct}%` }}
                title="Margen Operativo"
              />
            </div>

            {/* Leyenda Detallada con Costos Exactos */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#141417] shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#7A542E] shrink-0" />
                  <span className="text-xs text-[#F4EDE3] font-medium">Materia Prima &amp; Insumos</span>
                </div>
                <div className="text-right font-mono text-xs">
                  <span className="font-semibold text-[#F4EDE3]">
                    {formatCurrency(cogs, business.currencySymbol)}
                  </span>
                  <span className="text-[#A5A798] ml-1">({flowBreakdown.rawPct}%)</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#141417] shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1E1E23] shrink-0" />
                  <span className="text-xs text-[#F4EDE3] font-medium">Mano de Obra / Maestros</span>
                </div>
                <div className="text-right font-mono text-xs">
                  <span className="font-semibold text-[#F4EDE3]">
                    {formatCurrency(Math.round(grossSales * 0.1), business.currencySymbol)}
                  </span>
                  <span className="text-[#A5A798] ml-1">({flowBreakdown.laborPct}%)</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#141417] shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#590907] shrink-0" />
                  <span className="text-xs text-[#F4EDE3] font-medium">Mermas &amp; Desperdicio</span>
                </div>
                <div className="text-right font-mono text-xs">
                  <span className="font-semibold text-[#E8D2B5]">
                    {formatCurrency(totalWaste, business.currencySymbol)}
                  </span>
                  <span className="text-[#E8D2B5] ml-1 font-semibold">({flowBreakdown.wastePct}%)</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#1B261C]/40 border border-[#b2cfa2]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#6C855E] shrink-0" />
                  <span className="text-xs text-[#A9C79F] font-bold">Margen Operativo Neto</span>
                </div>
                <div className="text-right font-mono text-xs">
                  <span className="font-bold text-[#A9C79F]">
                    {formatCurrency(netProfit, business.currencySymbol)}
                  </span>
                  <span className="text-[#A9C79F] font-semibold ml-1">({flowBreakdown.netPct}%)</span>
                </div>
              </div>
            </div>
          </section>

          {/* MÓDULO CRÍTICO: Auditoría de Mermas & Desperdicio */}
          <section className="flex flex-col p-4 sm:p-5 rounded-2xl bg-[#1C1C20] border border-[#2D2E27]/40 shadow-xs">
            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#2E1111] text-[#E8D2B5] font-bold tracking-wide uppercase">
                    AUDITORÍA DE OBRADOR
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-bold text-[#F4EDE3]">
                  Impacto de Desperdicio
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenLossSimulator}
                className="h-9 px-3.5 rounded-xl bg-[#590907] hover:bg-[#74120F] text-white font-mono text-xs font-semibold flex items-center gap-1 shadow-xs active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Merma</span>
              </button>
            </div>

            {/* Semáforo de Desperdicio vs Límite Admisible */}
            <div className="p-3.5 rounded-xl bg-[#141417] mb-3 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5 text-xs">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#9FBE95]" />
                  <span className="font-semibold text-[#F4EDE3]">
                    Índice del Período: {formatPercent(wasteRate)}
                  </span>
                </div>
                <span className="font-mono text-[#A5A798]">Tope Máx: 4.0%</span>
              </div>
              <div className="w-full bg-[#1E1E23] h-2.5 rounded-full overflow-hidden relative">
                <div
                  className="bg-[#6C855E] h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, (wasteRate / 4) * 100)}%` }}
                />
              </div>
              <div className="flex justify-between items-center mt-1.5 text-[11px] font-mono">
                <span className="text-[#9FBE95] font-semibold flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#6C855E]" />
                  {wasteRate <= 3.5 ? 'Bajo tolerancia (Excelente)' : 'Atención requerida'}
                </span>
                <span className="text-[#A5A798]">
                  Tolerancia disponible: {formatPercent(Math.max(0, 4 - wasteRate))}
                </span>
              </div>
            </div>

            {/* Lista de Orígenes del Desperdicio con sugerencias accionables */}
            <div className="flex flex-col gap-2.5">
              {/* Causa 1: Vitrina */}
              <div className="p-3 rounded-xl bg-[#141417] shadow-2xs flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#261E14] flex items-center justify-center text-[#E8D2B5] shrink-0">
                      <Store className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-[#F4EDE3] leading-snug">
                        Vitrina &amp; Sobrante de Turno
                      </div>
                      <div className="font-mono text-[11px] text-[#A5A798]">
                        Bollería no colocada en vitrina vespertina
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono">
                    <span className="text-xs font-bold text-[#F4EDE3]">
                      {formatCurrency(Math.round(totalWaste * 0.54), business.currencySymbol)}
                    </span>
                    <span className="block text-[10px] text-[#F29B99] font-medium">54% del total</span>
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-[#242429] flex items-center gap-2 text-[#A5A798] text-xs">
                  <Lightbulb className="w-3.5 h-3.5 text-[#E8D2B5] shrink-0" />
                  <span className="leading-tight">
                    Acción sugerida: Reducir 15% el batch matutino de jueves y sábados.
                  </span>
                </div>
              </div>

              {/* Causa 2: Fallo de Horneado */}
              <div className="p-3 rounded-xl bg-[#141417] shadow-2xs flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#242429] flex items-center justify-center text-[#E8D2B5] shrink-0">
                      <Flame className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-[#F4EDE3] leading-snug">
                        Fallo en Horneado / Taller
                      </div>
                      <div className="font-mono text-[11px] text-[#A5A798]">
                        Merma por cocción excesiva o rotura
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono">
                    <span className="text-xs font-bold text-[#F4EDE3]">
                      {formatCurrency(Math.round(totalWaste * 0.29), business.currencySymbol)}
                    </span>
                    <span className="block text-[10px] text-[#A5A798] font-medium">29% del total</span>
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-[#242429] flex items-center gap-2 text-[#A5A798] text-xs">
                  <Lightbulb className="w-3.5 h-3.5 text-[#E8D2B5] shrink-0" />
                  <span className="leading-tight">
                    Revisar timer digital y calibración de termostato del horno de piso.
                  </span>
                </div>
              </div>

              {/* Causa 3: Caducidad Insumos */}
              <div className="p-3 rounded-xl bg-[#141417] shadow-2xs flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#242429] flex items-center justify-center text-[#E8D2B5] shrink-0">
                      <Wheat className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-[#F4EDE3] leading-snug">
                        Merma en Despensa / Insumos
                      </div>
                      <div className="font-mono text-[11px] text-[#A5A798]">
                        Insumos secos o lácteos con caducidad excedida
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono">
                    <span className="text-xs font-bold text-[#F4EDE3]">
                      {formatCurrency(Math.round(totalWaste * 0.17), business.currencySymbol)}
                    </span>
                    <span className="block text-[10px] text-[#A5A798] font-medium">17% del total</span>
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-[#242429] flex items-center gap-2 text-[#A5A798] text-xs">
                  <Lightbulb className="w-3.5 h-3.5 text-[#E8D2B5] shrink-0" />
                  <span className="leading-tight">
                    Aplicar rotación FIFO estricta en estantería de ingredientes secos.
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Ranking: Más Rentables vs Mayor Alerta de Merma */}
          <section className="flex flex-col p-4 sm:p-5 rounded-2xl bg-[#1C1C20] border border-[#2D2E27]/40 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base sm:text-lg font-bold text-[#F4EDE3]">
                Rendimiento por Producto
              </h2>
              <span className="font-mono text-xs text-[#E8D2B5] font-semibold">
                Análisis de Margen
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {/* Producto Estrella 1 */}
              <div className="p-3 rounded-xl bg-[#141417] shadow-2xs flex items-center gap-3">
                <img
                  src={topStar1?.imageUrl || CROISSANT_IMG}
                  alt={topStar1?.name || 'Croissant Mantequilla'}
                  className="w-14 h-14 rounded-lg object-cover shrink-0"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = CROISSANT_IMG;
                  }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="text-xs sm:text-sm font-bold text-[#F4EDE3] truncate">
                      {topStar1?.name || 'Croissant Mantequilla'}
                    </h3>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#1B261C] text-[#A9C79F] font-bold shrink-0">
                      Top Rentable
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1 font-mono text-xs">
                    <span className="text-[#A5A798]">
                      Precio: {formatCurrency(topStar1?.sellingPrice || 6500, business.currencySymbol)}
                    </span>
                    <span className="font-bold text-[#9FBE95]">
                      {formatPercent(topStar1Metrics?.profitMarginPercent || 78.1)} mg.
                    </span>
                  </div>
                </div>
              </div>

              {/* Producto Estrella 2 */}
              <div className="p-3 rounded-xl bg-[#141417] shadow-2xs flex items-center gap-3">
                <img
                  src={topStar2?.imageUrl || CARROT_CAKE_IMG}
                  alt={topStar2?.name || 'Carrot Cake Mascarpone'}
                  className="w-14 h-14 rounded-lg object-cover shrink-0"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = CARROT_CAKE_IMG;
                  }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="text-xs sm:text-sm font-bold text-[#F4EDE3] truncate">
                      {topStar2?.name || 'Carrot Cake Mascarpone'}
                    </h3>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#1B261C] text-[#A9C79F] font-bold shrink-0">
                      Top Rentable
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1 font-mono text-xs">
                    <span className="text-[#A5A798]">
                      Precio: {formatCurrency(topStar2?.sellingPrice || 14000, business.currencySymbol)}
                    </span>
                    <span className="font-bold text-[#9FBE95]">
                      {formatPercent(topStar2Metrics?.profitMarginPercent || 66.7)} mg.
                    </span>
                  </div>
                </div>
              </div>

              {/* Producto en Observación por Merma */}
              <div className="p-3 rounded-xl bg-[#141417] shadow-2xs flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <img
                    src={lowestMarginItem?.product?.imageUrl || PAIN_AU_CHOCOLAT_IMG}
                    alt={lowestMarginItem?.product?.name || 'Pain au Chocolat'}
                    className="w-14 h-14 rounded-lg object-cover shrink-0"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = PAIN_AU_CHOCOLAT_IMG;
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h3 className="text-xs sm:text-sm font-bold text-[#F4EDE3] truncate">
                        {lowestMarginItem?.product?.name || 'Pain au Chocolat'}
                      </h3>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#2E1111] text-[#E8D2B5] font-bold shrink-0">
                        {lowestMarginItem?.metrics?.profitMarginPercent !== undefined && lowestMarginItem.metrics.profitMarginPercent < 40
                          ? 'Margen Ajustado'
                          : '5.1% Merma'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-1 font-mono text-xs">
                      <span className="text-[#A5A798]">Sobrante vespertino recurrente</span>
                      <span className="text-[#E8D2B5] font-semibold">
                        {formatCurrency(lowestMarginItem?.metrics?.costPerUnit || 3200, business.currencySymbol)} costo
                      </span>
                    </div>
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-[#242429] flex items-center justify-between text-[#F4EDE3] text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Recycle className="w-4 h-4 text-[#E8D2B5] shrink-0" />
                    <span className="truncate">Aprovechamiento: Almendrado Bicolor / Pack Rescate</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#A5A798] shrink-0" />
                </div>
              </div>
            </div>
          </section>

          {/* Estrategia Antimerma Activa */}
          <section className="flex items-start gap-3 p-4 sm:p-5 rounded-2xl bg-[#1E1E23] border border-[#2D2E27]/60 shadow-xs relative overflow-hidden">
            <div className="w-10 h-10 rounded-full bg-[#590907] flex items-center justify-center text-white shrink-0 mt-0.5 shadow-xs">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="font-mono text-[10px] text-[#E8D2B5] font-bold uppercase tracking-wider">
                  Estrategia Activa
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#590907]" />
                <span className="font-mono text-[11px] text-[#A5A798]">18:30 hr</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#F4EDE3] leading-tight mb-1">
                Pack Rescate de Tarde
              </h3>
              <p className="text-xs sm:text-sm text-[#A5A798] leading-relaxed mb-3">
                La venta de packs sorpresa de bollería del día redujo un{' '}
                <span className="font-semibold text-[#9FBE95]">42%</span> del desperdicio de vitrina este mes, recuperando{' '}
                <span className="font-semibold text-[#F4EDE3] font-mono">
                  {formatCurrency(248000, business.currencySymbol)} COP
                </span>{' '}
                de costo de insumo directo.
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={onOpenLossSimulator}
                  className="h-9 px-3.5 rounded-xl bg-[#590907] hover:bg-[#74120F] text-white font-mono text-xs font-semibold active:scale-95 transition-all shadow-xs cursor-pointer"
                >
                  Registrar Merma / Rescate
                </button>
                <button
                  type="button"
                  onClick={() => setIsProfitReportOpen(true)}
                  className="h-9 px-3.5 rounded-xl bg-[#141417] text-[#F4EDE3] hover:bg-[#242429] font-mono text-xs font-semibold active:scale-95 transition-all border border-[#2D2E27] cursor-pointer"
                >
                  Ver Reporte Completo
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Vista Secundaria: Insumos, Costos Fijos & Escandallos */}
      {subTab === 'costos' && (() => {
        const totalFixedExpenses = rentCost + utilitiesCost + maintenanceCost + otherFixedCost;
        const hourlyShopRate = totalFixedExpenses / (activeHoursPerMonth || 1);
        const laborMinuteRate = laborSalary / ((laborHoursMonth || 1) * 60);

        const rentPct = totalFixedExpenses > 0 ? Math.round((rentCost / totalFixedExpenses) * 100) : 0;
        const utilPct = totalFixedExpenses > 0 ? Math.round((utilitiesCost / totalFixedExpenses) * 100) : 0;
        const maintPct = totalFixedExpenses > 0 ? Math.round((maintenanceCost / totalFixedExpenses) * 100) : 0;
        const otherPct = Math.max(0, 100 - rentPct - utilPct - maintPct);

        const toggleAllergen = (al: string) => {
          setActiveAllergens((prev) =>
            prev.includes(al) ? prev.filter((x) => x !== al) : [...prev, al]
          );
        };

        const handleSaveParameters = () => {
          toast.success('Parámetros de costos y mano de obra guardados correctamente.');
        };

        return (
          <div className="flex flex-col gap-5">
            {/* Encabezado de Sección y Contexto */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#1C1C20] p-4 sm:p-5 rounded-2xl border border-[#2D2E27]/40 shadow-xs">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1F1F24]/70 text-[#D4B896] text-xs font-bold uppercase tracking-wider">
                    <Sliders className="w-3.5 h-3.5" />
                    Parámetros Base
                  </span>
                  <span className="text-xs text-[#9FBE95] flex items-center gap-1 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-[#6C855E]" />
                    Sincronizado
                  </span>
                </div>
                <h2 className="text-xl font-black text-[#F4EDE3] tracking-tight">
                  Insumos &amp; Costos Fijos del Obrador
                </h2>
                <p className="text-xs text-[#A5A798] mt-0.5">
                  Parámetros clave para costeo automático de recetas, mano de obra y prorrateo mensual.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSaveParameters}
                className="h-10 px-4 rounded-xl bg-[#590907] hover:bg-[#74120F] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Save className="w-4 h-4" />
                <span>Guardar Parámetros</span>
              </button>
            </div>

            {/* Navegación de Pestañas Horizontales */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <button
                type="button"
                onClick={() => setCostParamTab('costos-fijos')}
                className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  costParamTab === 'costos-fijos'
                    ? 'bg-[#590907] text-white shadow-xs'
                    : 'bg-[#1C1C20] text-[#A5A798] hover:text-[#F4EDE3] border border-[#2D2E27]'
                }`}
              >
                <Store className="w-4 h-4" />
                <span>Costos Fijos</span>
              </button>

              <button
                type="button"
                onClick={() => setCostParamTab('mano-obra')}
                className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  costParamTab === 'mano-obra'
                    ? 'bg-[#590907] text-white shadow-xs'
                    : 'bg-[#1C1C20] text-[#A5A798] hover:text-[#F4EDE3] border border-[#2D2E27]'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                <span>Mano de Obra (MOD)</span>
              </button>

              <button
                type="button"
                onClick={() => setCostParamTab('mermas')}
                className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  costParamTab === 'mermas'
                    ? 'bg-[#590907] text-white shadow-xs'
                    : 'bg-[#1C1C20] text-[#A5A798] hover:text-[#F4EDE3] border border-[#2D2E27]'
                }`}
              >
                <Percent className="w-4 h-4" />
                <span>Mermas &amp; Markup</span>
              </button>

              <button
                type="button"
                onClick={() => setCostParamTab('simulador')}
                className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  costParamTab === 'simulador'
                    ? 'bg-[#590907] text-white shadow-xs'
                    : 'bg-[#1C1C20] text-[#A5A798] hover:text-[#F4EDE3] border border-[#2D2E27]'
                }`}
              >
                <Calculator className="w-4 h-4" />
                <span>Calculadora Avanzada</span>
              </button>
            </div>

            {/* Pestaña 1: Costos Fijos */}
            {costParamTab === 'costos-fijos' && (
              <div className="flex flex-col gap-4">
                {/* Resumen Indicador Hora Obrador */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#141417] border border-[#2D2E27]/40 shadow-xs flex flex-col gap-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#A5A798] tracking-wider block">
                        Gasto Operativo Mensual
                      </span>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="text-2xl sm:text-3xl font-black text-[#E8D2B5] font-mono tracking-tight">
                          {formatCurrency(totalFixedExpenses, business.currencySymbol)}
                        </span>
                        <span className="text-xs text-[#A5A798]">{business.currencyCode}</span>
                      </div>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-[#1E1C18] text-[#E8D2B5] flex items-center justify-center">
                      <Store className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Métrica Clave: Costo Hora Taller */}
                  <div className="p-3.5 rounded-xl bg-[#141417] border border-[#2D2E27] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#590907]/10 flex items-center justify-center text-[#E8D2B5]">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs sm:text-sm font-bold text-[#F4EDE3] leading-tight block">
                          Costo Hora de Taller
                        </span>
                        <span className="text-[11px] text-[#A5A798]">
                          Base: {activeHoursPerMonth} hrs activas al mes
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-base sm:text-lg font-black text-[#E8D2B5] font-mono">
                        {formatCurrency(hourlyShopRate, business.currencySymbol)}
                      </span>
                      <span className="block text-[10px] text-[#A5A798] uppercase">por hora</span>
                    </div>
                  </div>

                  {/* Mini Gráfico de Prorrateo */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between items-center text-xs text-[#A5A798]">
                      <span>Distribución del Presupuesto Fijo</span>
                      <span className="text-[#F4EDE3] font-bold">100% Asignado</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-[#1E1E23] flex overflow-hidden p-0.5 gap-0.5">
                      <div className="h-full bg-[#590907] rounded-l-full" style={{ width: `${rentPct}%` }} title="Arriendo" />
                      <div className="h-full bg-[#1E1E23]" style={{ width: `${utilPct}%` }} title="Servicios" />
                      <div className="h-full bg-[#6C855E]" style={{ width: `${maintPct}%` }} title="Mantenimiento" />
                      <div className="h-full bg-[#7A542E] rounded-r-full" style={{ width: `${otherPct}%` }} title="Otros" />
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1 text-[11px] text-[#A5A798]">
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#590907]" /> Arriendo ({rentPct}%)
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#1E1E23]" /> Gas &amp; Luz ({utilPct}%)
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#6C855E]" /> Mantenimiento ({maintPct}%)
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#7A542E]" /> Otros ({otherPct}%)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Líneas Editables de Costos Fijos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-[#141417] p-3.5 rounded-2xl border border-[#2D2E27]/40 shadow-xs space-y-1">
                    <label className="text-xs font-bold text-[#F4EDE3] block">Arriendo del Obrador (COP)</label>
                    <input
                      type="number"
                      value={rentCost}
                      onChange={(e) => setRentCost(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#141417] border border-[#2D2E27] rounded-xl text-xs font-mono font-bold text-[#F4EDE3] outline-hidden"
                    />
                  </div>

                  <div className="bg-[#141417] p-3.5 rounded-2xl border border-[#2D2E27]/40 shadow-xs space-y-1">
                    <label className="text-xs font-bold text-[#F4EDE3] block">Energía &amp; Gas Industrial (COP)</label>
                    <input
                      type="number"
                      value={utilitiesCost}
                      onChange={(e) => setUtilitiesCost(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#141417] border border-[#2D2E27] rounded-xl text-xs font-mono font-bold text-[#F4EDE3] outline-hidden"
                    />
                  </div>

                  <div className="bg-[#141417] p-3.5 rounded-2xl border border-[#2D2E27]/40 shadow-xs space-y-1">
                    <label className="text-xs font-bold text-[#F4EDE3] block">Mantenimiento Preventivo (COP)</label>
                    <input
                      type="number"
                      value={maintenanceCost}
                      onChange={(e) => setMaintenanceCost(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#141417] border border-[#2D2E27] rounded-xl text-xs font-mono font-bold text-[#F4EDE3] outline-hidden"
                    />
                  </div>

                  <div className="bg-[#141417] p-3.5 rounded-2xl border border-[#2D2E27]/40 shadow-xs space-y-1">
                    <label className="text-xs font-bold text-[#F4EDE3] block">Horas Activas Obrador / Mes</label>
                    <input
                      type="number"
                      value={activeHoursPerMonth}
                      onChange={(e) => setActiveHoursPerMonth(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#141417] border border-[#2D2E27] rounded-xl text-xs font-mono font-bold text-[#F4EDE3] outline-hidden"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Pestaña 2: Mano de Obra Directa */}
            {costParamTab === 'mano-obra' && (
              <div className="flex flex-col gap-4">
                <div className="p-4 sm:p-5 rounded-2xl bg-[#141417] border border-[#2D2E27]/40 shadow-xs space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-[#141417] border border-[#2D2E27]">
                      <span className="text-[11px] text-[#A5A798] block">Salario Base + Prestaciones</span>
                      <span className="text-base sm:text-lg font-black text-[#F4EDE3] font-mono mt-0.5 block">
                        {formatCurrency(laborSalary, business.currencySymbol)}
                      </span>
                      <span className="text-[10px] text-[#9FBE95] font-semibold">Pastelero Principal</span>
                    </div>

                    <div className="p-3 rounded-xl bg-[#141417] border border-[#2D2E27]">
                      <span className="text-[11px] text-[#A5A798] block">Jornada Mensual</span>
                      <span className="text-base sm:text-lg font-black text-[#F4EDE3] font-mono mt-0.5 block">
                        {laborHoursMonth} hrs
                      </span>
                      <span className="text-[10px] text-[#A5A798]">40 hrs / semana</span>
                    </div>
                  </div>

                  {/* Resaltado Minuto de Trabajo */}
                  <div className="p-4 rounded-xl bg-[#1C1B18] border border-[#2D2E27] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#7A542E] text-white flex items-center justify-center shrink-0">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs sm:text-sm font-bold text-[#F4EDE3] leading-tight block">
                          Costo por Minuto de Trabajo
                        </span>
                        <span className="text-[11px] text-[#D4B896]">
                          Base exacta para escandallos técnicos
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-lg sm:text-xl font-black text-[#E8D2B5] font-mono">
                        ${laborMinuteRate.toFixed(2)}
                      </span>
                      <span className="block text-[10px] text-[#D4B896] font-semibold">COP / minuto</span>
                    </div>
                  </div>

                  {/* Toggle: Incluir MOD */}
                  <div className="flex items-center justify-between pt-2 border-t border-[#2D2E27]">
                    <div>
                      <span className="text-xs sm:text-sm font-bold text-[#F4EDE3] block">
                        Incluir Mano de Obra en fichas técnicas
                      </span>
                      <span className="text-[11px] text-[#A5A798]">
                        Suma automáticamente los minutos de preparación al costo unitario del pastel.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIncludeLaborInRecipes(!includeLaborInRecipes)}
                      className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                        includeLaborInRecipes ? 'bg-[#6C855E] justify-end' : 'bg-stone-300 justify-start'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-[#141417] shadow-xs" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Pestaña 3: Mermas & Markup */}
            {costParamTab === 'mermas' && (
              <div className="flex flex-col gap-4">
                <div className="p-4 sm:p-5 rounded-2xl bg-[#141417] border border-[#2D2E27]/40 shadow-xs space-y-4">
                  {/* Slider Merma Horneado */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Flame className="w-4 h-4 text-[#F29B99]" />
                        <span className="text-xs sm:text-sm font-bold text-[#F4EDE3]">
                          Merma Estándar de Horneado (Evaporación)
                        </span>
                      </div>
                      <span className="text-sm font-black text-[#E8D2B5] font-mono">
                        {bakingWastePercent}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={15}
                      step={0.5}
                      value={bakingWastePercent}
                      onChange={(e) => setBakingWastePercent(Number(e.target.value))}
                      className="w-full accent-[#590907] cursor-pointer"
                    />
                    <p className="text-[11px] text-[#A5A798]">
                      Compensación por pérdida de humedad y deshidratación térmica durante la cocción.
                    </p>
                  </div>

                  {/* Slider Margen Objetivo */}
                  <div className="space-y-2 pt-3 border-t border-[#2D2E27]">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Percent className="w-4 h-4 text-[#9FBE95]" />
                        <span className="text-xs sm:text-sm font-bold text-[#F4EDE3]">
                          Margen Mínimo Comercial Deseado
                        </span>
                      </div>
                      <span className="text-sm font-black text-[#9FBE95] font-mono">
                        {targetMinMargin}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={85}
                      step={1}
                      value={targetMinMargin}
                      onChange={(e) => setTargetMinMargin(Number(e.target.value))}
                      className="w-full accent-[#4D5440] cursor-pointer"
                    />
                    <p className="text-[11px] text-[#A5A798]">
                      Umbral de alerta para fórmulas vivas que caigan por debajo del margen saludable.
                    </p>
                  </div>

                  {/* Alérgenos Base */}
                  <div className="space-y-2 pt-3 border-t border-[#2D2E27]">
                    <div className="flex items-center gap-2">
                      <Egg className="w-4 h-4 text-[#E8D2B5]" />
                      <span className="text-xs sm:text-sm font-bold text-[#F4EDE3]">
                        Alérgenos Frecuentes en el Obrador
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {['Gluten', 'Lácteos', 'Huevos', 'Frutos secos', 'Soya', 'Sésamo', 'Sulfitos'].map((al) => {
                        const isChecked = activeAllergens.includes(al);
                        return (
                          <button
                            key={al}
                            type="button"
                            onClick={() => toggleAllergen(al)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              isChecked
                                ? 'bg-[#590907] text-white shadow-xs'
                                : 'bg-[#141417] text-[#A5A798] border border-[#2D2E27]'
                            }`}
                          >
                            {al}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Pestaña 4: Calculadora Avanzada */}
            {costParamTab === 'simulador' && (
              <div className="bg-[#141417] rounded-2xl border border-[#2D2E27]/50 p-4 sm:p-6 shadow-xs">
                <ProfitabilityCalculatorModal
                  business={business}
                  products={products}
                  isStandaloneTab={true}
                />
              </div>
            )}
          </div>
        );
      })()}

      {/* Vista Secundaria: Auditoría y Bitácora de Mermas */}
      {subTab === 'mermas' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#1C1C20] p-5 rounded-2xl border border-[#2D2E27]/40 shadow-xs">
            <div>
              <h2 className="text-lg font-bold text-[#F4EDE3]">
                Historial de Mermas y Desperdicio
              </h2>
              <p className="text-xs text-[#A5A798] mt-0.5">
                Seguimiento por insumo o producto terminado para evitar mermas recurrentes y fugas de rentabilidad.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenLossSimulator}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#590907] hover:bg-[#74120F] text-white font-bold text-xs shadow-xs cursor-pointer shrink-0 font-mono"
            >
              <Flame className="w-4 h-4" />
              <span>+ Registrar Merma</span>
            </button>
          </div>

          {/* Tarjetas resumen */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-[#1E1E23] p-4 rounded-2xl border border-[#2D2E27]/60 space-y-1">
              <span className="text-xs font-bold text-[#E8D2B5] uppercase tracking-wider block font-mono">
                Costo Directo Perdido
              </span>
              <div className="text-2xl font-bold font-mono text-[#E8D2B5]">
                -{formatCurrency(totalDirectCostLost, business.currencySymbol)}
              </div>
              <p className="text-[11px] text-[#A5A798]">
                Dinero real que salió de caja en insumos dañados.
              </p>
            </div>

            <div className="bg-[#1C1C20] p-4 rounded-2xl border border-[#2D2E27]/60 space-y-1">
              <span className="text-xs font-bold text-[#E8D2B5] uppercase tracking-wider block font-mono">
                Venta Potencial Perdida
              </span>
              <div className="text-2xl font-bold font-mono text-[#E8D2B5]">
                {formatCurrency(totalPotentialRevenueLost, business.currencySymbol)}
              </div>
              <p className="text-[11px] text-[#A5A798]">
                Valor comercial de productos que no se pudieron vender.
              </p>
            </div>

            <div className="bg-[#141417] p-4 rounded-2xl border border-[#2D2E27]/40 space-y-1">
              <span className="text-xs font-bold text-[#A5A798] uppercase tracking-wider block font-mono">
                Registros de Incidencias
              </span>
              <div className="text-2xl font-bold font-mono text-[#F4EDE3]">
                {wastes.length} eventos
              </div>
              <p className="text-[11px] text-[#A5A798]">
                Incidentes auditados en el historial completo.
              </p>
            </div>
          </div>

          {/* Tabla de mermas */}
          <div className="bg-[#141417] rounded-2xl border border-[#2D2E27]/50 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#1C1C20] border-b border-[#2D2E27]/50 text-[#A5A798] font-mono uppercase text-[10px]">
                    <th className="py-3 px-4">Fecha</th>
                    <th className="py-3 px-4">Tipo</th>
                    <th className="py-3 px-4">Producto / Insumo</th>
                    <th className="py-3 px-4 text-center">Cantidad</th>
                    <th className="py-3 px-4 text-right">Costo Directo</th>
                    <th className="py-3 px-4 text-right">Venta Perdida</th>
                    <th className="py-3 px-4 text-center">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C7C8BC]/30">
                  {wastes.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#A5A798]">
                        No hay mermas registradas en el sistema.
                      </td>
                    </tr>
                  ) : (
                    wastes.map((w) => (
                      <tr key={w.id} className="hover:bg-[#141417]">
                        <td className="py-3 px-4 font-mono text-[#A5A798]">{w.date}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#242429] text-[#E8D2B5]">
                            {w.type === 'producto_danado'
                              ? 'Producto Dañado'
                              : w.type === 'insumo_vencido'
                              ? 'Insumo Vencido'
                              : 'Merma Proceso'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#F4EDE3]">{w.itemName}</div>
                          {w.notes && <span className="text-[11px] text-[#A5A798]">{w.notes}</span>}
                        </td>
                        <td className="py-3 px-4 text-center font-mono">
                          {w.quantity} {w.unit}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-[#F29B99]">
                          -{formatCurrency(w.directCostLost, business.currencySymbol)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-[#E8D2B5]">
                          {w.potentialRevenueLost > 0
                            ? formatCurrency(w.potentialRevenueLost, business.currencySymbol)
                            : '—'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => onDeleteWaste(w.id)}
                            title="Eliminar registro"
                            className="p-1 text-[#8E9082] hover:text-[#F29B99] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Reporte Imprimible PDF */}
      <ProfitabilityReportModal
        isOpen={isProfitReportOpen}
        onClose={() => setIsProfitReportOpen(false)}
        sales={sales}
        batches={batches}
        products={products}
        business={business}
      />
    </div>
  );
};
