import React, { useState, useMemo } from 'react';
import { toast } from 'sonner';
import {
  Boxes,
  ShoppingCart,
  History,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Flame,
  Search,
  Share2,
  Edit2,
  Trash2,
  ArrowDownRight,
  ArrowUpRight,
  Package,
} from 'lucide-react';
import {
  BusinessProfile,
  Ingredient,
  Product,
  ProductionBatch,
  WasteRecord,
} from '../entities';
import {
  formatCurrency,
  StockService,
  normalizeCategoryName,
  buildSupplierWhatsAppUrl,
  getExpirationAlert,
} from '../shared/lib';
import { ConfirmDialog, PRODUCT_FALLBACK_SVG } from '../shared/ui';
import { IngredientFormModal } from '../features/ingredients/components/IngredientFormModal';
import { CATEGORY_DEFINITIONS } from '../features/ingredients/components/ingredientCategories';

interface InventoryPageProps {
  ingredients: Ingredient[];
  products?: Product[];
  batches: ProductionBatch[];
  wastes: WasteRecord[];
  business: BusinessProfile;
  initialSubTab?: 'existencias' | 'reposicion' | 'movimientos';
  onSaveIngredient: (ingredient: Ingredient) => boolean | void | Promise<boolean | void>;
  onDeleteIngredient: (id: string) => void;
  onUpdateIngredientStock: (id: string, newStock: number) => void;
  onOpenLossSimulator: () => void;
}

const FALLBACK_INGREDIENT_IMG = 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80';

const INGREDIENT_IMAGES: Record<string, string> = {
  mantequilla: 'https://lh3.googleusercontent.com/aida-public/AB6AXuApthAa8Le6O8Y3eN95jAPhA4ABiuXclLBm-h171KL42jAe4_CkaQ2SZltHHHzzlQg-VtjkpGiPvyRaa-k1dMGUoNzvT4YShC90AEctDFuUN1Cy2kKvCSqQF-WzY-UetGWeEOHK_wnmEql0npDY44lmcYsP5pheewYN39ToVqCgbnNokt_TpIrRIOUraTNLEZYQ9oEF4j7bj5bZF60hzqryPpnN2bQ_NvPL9NZkKRs',
  harina: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80',
  chocolate: 'https://images.unsplash.com/photo-1548907040-4baa42d10919?auto=format&fit=crop&w=400&q=80',
  azucar: 'https://images.unsplash.com/photo-1581441363689-1f3c3c414635?auto=format&fit=crop&w=400&q=80',
  empaque: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=400&q=80',
};

const getIngredientImage = (name: string, category: string): string => {
  const n = (name + ' ' + category).toLowerCase();
  if (n.includes('mantequilla') || n.includes('grasa') || n.includes('crema')) return INGREDIENT_IMAGES.mantequilla ?? FALLBACK_INGREDIENT_IMG;
  if (n.includes('harina') || n.includes('polvo') || n.includes('levadura')) return INGREDIENT_IMAGES.harina ?? FALLBACK_INGREDIENT_IMG;
  if (n.includes('choco') || n.includes('cacao')) return INGREDIENT_IMAGES.chocolate ?? FALLBACK_INGREDIENT_IMG;
  if (n.includes('azúcar') || n.includes('azucar') || n.includes('endulzante')) return INGREDIENT_IMAGES.azucar ?? FALLBACK_INGREDIENT_IMG;
  if (n.includes('caja') || n.includes('empaque') || n.includes('bolsa') || n.includes('cinta')) return INGREDIENT_IMAGES.empaque ?? FALLBACK_INGREDIENT_IMG;
  return FALLBACK_INGREDIENT_IMG;
};

export const InventoryPage: React.FC<InventoryPageProps> = ({
  ingredients,
  products = [],
  batches,
  wastes,
  business,
  initialSubTab = 'existencias',
  onSaveIngredient,
  onDeleteIngredient,
  onUpdateIngredientStock,
  onOpenLossSimulator,
}) => {
  const [subTab, setSubTab] = useState<'existencias' | 'reposicion' | 'movimientos'>(initialSubTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'todos' | 'critico' | 'por_agotar' | 'optimo'>('todos');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('todos');
  const [copiedList, setCopiedList] = useState(false);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
  const [ingredientToDelete, setIngredientToDelete] = useState<Ingredient | null>(null);

  React.useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const { items: shoppingListItems, totalEstimatedRestockCost } =
    StockService.buildShoppingList(ingredients);

  // Stock status classifications
  const stockClassification = useMemo(() => {
    let critico = 0;
    let porAgotar = 0;
    let optimo = 0;

    ingredients.forEach((ing) => {
      const stock = ing.currentStock ?? 0;
      const min = ing.minStockAlert ?? 0;
      if (stock <= min * 0.5 || stock === 0) {
        critico++;
      } else if (stock <= min) {
        porAgotar++;
      } else {
        optimo++;
      }
    });

    return { critico, porAgotar, optimo };
  }, [ingredients]);

  const getStatusOfIngredient = (ing: Ingredient): 'critico' | 'por_agotar' | 'optimo' => {
    const stock = ing.currentStock ?? 0;
    const min = ing.minStockAlert ?? 0;
    if (stock <= min * 0.5 || stock === 0) return 'critico';
    if (stock <= min) return 'por_agotar';
    return 'optimo';
  };

  const filteredIngredients = useMemo(() => {
    return ingredients.filter((ing) => {
      const status = getStatusOfIngredient(ing);
      const matchesStatus =
        selectedStatusFilter === 'todos' || status === selectedStatusFilter;

      const normalizedCat = normalizeCategoryName(ing.category);
      const matchesCat =
        selectedCategoryFilter === 'todos' || normalizedCat === selectedCategoryFilter;

      const matchesSearch =
        ing.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (ing.notes && ing.notes.toLowerCase().includes(searchTerm.toLowerCase()));

      return matchesStatus && matchesCat && matchesSearch;
    });
  }, [ingredients, selectedStatusFilter, selectedCategoryFilter, searchTerm]);

  const handleCopyShoppingList = () => {
    if (shoppingListItems.length === 0) return;
    let text = `*LISTA INTELIGENTE DE COMPRAS - ${business.businessName || 'Dulcinea'}*\n`;
    text += `Insumos requeridos: ${shoppingListItems.length}\n`;
    text += `----------------------------------------\n`;
    shoppingListItems.forEach((item, idx) => {
      const unit = item.ingredient.purchasePackageUnit;
      text += `${idx + 1}. *${item.ingredient.name}*\n`;
      text += `   Stock: ${item.currentStock} ${unit} (Mín: ${item.minStockAlert} ${unit})\n`;
      text += `   Pedir: ${item.packagesNeeded} paq. (~${formatCurrency(item.estimatedCost, business.currencySymbol)})\n`;
    });
    text += `----------------------------------------\n`;
    text += `Total estimado: ${formatCurrency(totalEstimatedRestockCost, business.currencySymbol)}\n`;

    navigator.clipboard.writeText(text);
    setCopiedList(true);
    toast.success('Lista de compras copiada al portapapeles.');
    setTimeout(() => setCopiedList(false), 3000);
  };

  const handleShareWhatsApp = () => {
    if (shoppingListItems.length === 0) {
      toast.info('No hay insumos por reponer actualmente.');
      return;
    }
    const url = buildSupplierWhatsAppUrl(
      shoppingListItems,
      business.businessName || 'Dulcinea',
      business.currencySymbol,
      totalEstimatedRestockCost
    );
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleRestockEntry = (
    ing: Ingredient,
    currentStock: number,
    packagesToAdd = 1
  ) => {
    const pkgQty = ing.purchasePackageQuantity > 0 ? ing.purchasePackageQuantity : 1;
    const addedQty = Math.round(packagesToAdd * pkgQty * 100) / 100;
    const newStock = Math.round((currentStock + addedQty) * 100) / 100;
    onUpdateIngredientStock(ing.id, newStock);
    toast.success(
      `Entrada registrada: +${addedQty} ${ing.purchasePackageUnit} de ${ing.name} (Stock: ${newStock} ${ing.purchasePackageUnit}).`
    );
  };

  const ingredientWastes = wastes.filter((w) => w.type === 'insumo_vencido');

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto pb-12">
      {/* 1. Cabecera de sección */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-dc-ink tracking-tight">
                Ingredientes
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-dc-ok-bg text-dc-ok-text text-xs font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#6C855E] animate-pulse" />
                Cuánto tengo
              </span>
            </div>
            <p className="text-sm text-dc-ink-muted">
              Cuánto tienes hoy, alertas mínimas y lista de compras
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenLossSimulator}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-dc-danger-bg hover:bg-dc-danger-bg text-dc-danger-text border border-dc-danger-border text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <Flame className="w-4 h-4 text-dc-danger-text" />
              <span>Registrar Merma</span>
            </button>
          </div>
        </div>

        {/* Buscador y Botón Nuevo Insumo */}
        <div className="flex items-center gap-2.5 pt-1">
          <div className="flex-1 flex items-center bg-dc-input px-3.5 py-2.5 rounded-xl text-dc-ink shadow-inner">
            <Search className="w-4 h-4 text-dc-ink-subtle mr-2 shrink-0" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar harina, mantequilla, empaques..."
              className="w-full bg-transparent border-none outline-hidden text-sm text-dc-ink placeholder:text-dc-ink-subtle"
            />
          </div>

          <button
            onClick={() => {
              setEditingIngredient(null);
              setIsModalOpen(true);
            }}
            className="h-11 px-4 sm:px-5 rounded-xl bg-dc-brand hover:bg-dc-brand-hover text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo Insumo</span>
          </button>
        </div>
      </section>

      {/* 2. Resumen de Alertas / Semáforo de Stock */}
      <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <button
          type="button"
          onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'critico' ? 'todos' : 'critico')}
          className={`flex flex-col items-start justify-between p-3.5 rounded-2xl shadow-xs transition-all cursor-pointer text-left ${
            selectedStatusFilter === 'critico'
              ? 'ring-2 ring-dc-brand bg-dc-danger-bg'
              : 'bg-dc-danger-bg/90 hover:bg-dc-danger-bg'
          } text-[#3E0605]`}
        >
          <div className="flex items-center justify-between w-full mb-1">
            <AlertTriangle className="w-4 h-4 text-dc-danger-text" />
            <span className="text-xl sm:text-2xl font-black font-mono">
              {stockClassification.critico}
            </span>
          </div>
          <span className="text-xs font-bold">Críticos</span>
          <span className="text-[10px] text-[#3E0605]/80">&le;50% del mínimo</span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'por_agotar' ? 'todos' : 'por_agotar')}
          className={`flex flex-col items-start justify-between p-3.5 rounded-2xl shadow-xs transition-all cursor-pointer text-left ${
            selectedStatusFilter === 'por_agotar'
              ? 'ring-2 ring-[#7A542E] bg-dc-warn-bg'
              : 'bg-dc-warn-bg/90 hover:bg-dc-warn-bg'
          } text-dc-accent`}
        >
          <div className="flex items-center justify-between w-full mb-1">
            <Boxes className="w-4 h-4 text-dc-accent" />
            <span className="text-xl sm:text-2xl font-black font-mono">
              {stockClassification.porAgotar}
            </span>
          </div>
          <span className="text-xs font-bold">Por agotar</span>
          <span className="text-[10px] text-dc-accent/80">&le;100% del mínimo</span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'optimo' ? 'todos' : 'optimo')}
          className={`flex flex-col items-start justify-between p-3.5 rounded-2xl shadow-xs transition-all cursor-pointer text-left ${
            selectedStatusFilter === 'optimo'
              ? 'ring-2 ring-[#4D5440] bg-dc-ok-bg'
              : 'bg-dc-ok-bg/90 hover:bg-dc-ok-bg'
          } text-dc-ok-text`}
        >
          <div className="flex items-center justify-between w-full mb-1">
            <CheckCircle2 className="w-4 h-4 text-dc-ok-icon" />
            <span className="text-xl sm:text-2xl font-black font-mono">
              {stockClassification.optimo}
            </span>
          </div>
          <span className="text-xs font-bold">Óptimos</span>
          <span className="text-[10px] text-dc-ok-text/80">&gt; Stock seguro</span>
        </button>
      </section>

      {/* 3. Lista Inteligente de Compras (Bloque destacado) */}
      {shoppingListItems.length > 0 && (
        <section className="rounded-2xl bg-dc-warn-bg/60 border border-dc-border p-4 sm:p-5 shadow-xs flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#7A542E] text-white flex items-center justify-center shrink-0 shadow-xs">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <div className="flex flex-col min-w-0">
                <h2 className="text-base font-bold text-dc-accent truncate">
                  Lista Inteligente de Compras
                </h2>
                <p className="text-xs text-dc-accent-ochre">
                  {shoppingListItems.length} insumos requieren reposición para el obrador
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1 border-t border-dc-border/60 flex-wrap">
            <div className="flex flex-col">
              <span className="text-[10px] text-dc-accent-ochre uppercase font-bold tracking-wider">
                Presupuesto estimado
              </span>
              <span className="text-lg sm:text-xl font-black text-dc-accent font-mono">
                {formatCurrency(totalEstimatedRestockCost, business.currencySymbol)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShoppingList}
                className="h-10 px-3.5 rounded-xl bg-dc-card border border-dc-border text-dc-accent text-xs font-bold flex items-center gap-1.5 shadow-xs hover:bg-dc-card transition-all cursor-pointer"
              >
                {copiedList ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiedList ? 'Copiada' : 'Copiar'}</span>
              </button>

              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="h-10 px-4 rounded-xl bg-dc-brand hover:bg-dc-brand-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>WhatsApp</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Navegación de Sub-pestañas */}
      <div className="flex items-center bg-dc-elevated p-1 rounded-2xl border border-dc-border overflow-x-auto gap-1">
        <button
          type="button"
          onClick={() => setSubTab('existencias')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
            subTab === 'existencias'
              ? 'bg-dc-card text-dc-accent shadow-xs'
              : 'text-dc-ink-muted hover:text-dc-ink'
          }`}
        >
          <Boxes className="w-4 h-4" />
          <span>Existencias &amp; Semáforo</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-dc-input text-dc-ink font-mono">
            {ingredients.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('reposicion')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
            subTab === 'reposicion'
              ? 'bg-dc-card text-dc-accent shadow-xs'
              : 'text-dc-ink-muted hover:text-dc-ink'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Lista de Reposición</span>
          {shoppingListItems.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-dc-brand-soft text-white font-mono font-bold">
              {shoppingListItems.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setSubTab('movimientos')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
            subTab === 'movimientos'
              ? 'bg-dc-card text-dc-accent shadow-xs'
              : 'text-dc-ink-muted hover:text-dc-ink'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Movimientos &amp; Mermas</span>
        </button>
      </div>

      {/* Sub-Tab 1: Existencias y Semáforo */}
      {subTab === 'existencias' && (
        <div className="flex flex-col gap-4">
          {/* Categorías Horizontales */}
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategoryFilter('todos')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategoryFilter === 'todos'
                  ? 'bg-dc-brand text-white shadow-xs'
                  : 'bg-dc-card text-dc-ink-muted hover:text-dc-ink border border-dc-border'
              }`}
            >
              Todas ({ingredients.length})
            </button>
            {CATEGORY_DEFINITIONS.map((cat) => {
              const count = ingredients.filter(
                (ing) => normalizeCategoryName(ing.category) === cat.id
              ).length;
              if (count === 0) return null;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryFilter(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategoryFilter === cat.id
                      ? 'bg-dc-brand text-white shadow-xs'
                      : 'bg-dc-card text-dc-ink-muted hover:text-dc-ink border border-dc-border'
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>

          {/* Cards de Insumos */}
          {filteredIngredients.length === 0 ? (
            <div className="bg-dc-card rounded-2xl border border-dc-border p-10 text-center text-dc-ink-muted space-y-3 shadow-xs">
              <Boxes className="w-10 h-10 mx-auto text-dc-ink-subtle" />
              <p className="text-sm font-medium">No se encontraron insumos con los filtros seleccionados.</p>
              <button
                onClick={() => {
                  setSelectedStatusFilter('todos');
                  setSelectedCategoryFilter('todos');
                  setSearchTerm('');
                }}
                className="px-4 py-2 rounded-xl bg-dc-brand text-white font-bold text-xs hover:bg-dc-brand-hover transition-all cursor-pointer"
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredIngredients.map((ing) => {
                const status = getStatusOfIngredient(ing);
                const expAlert = getExpirationAlert(ing);
                const currentStock = ing.currentStock ?? 0;
                const minStock = ing.minStockAlert ?? 0;
                const percent = minStock > 0 ? Math.min(100, Math.round((currentStock / minStock) * 100)) : 100;
                const imgUrl = getIngredientImage(ing.name, ing.category);

                return (
                  <article
                    key={ing.id}
                    className="flex flex-col bg-dc-card rounded-2xl p-4 border border-dc-border shadow-xs gap-3 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={imgUrl}
                          alt={ing.name}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 shadow-inner"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = PRODUCT_FALLBACK_SVG;
                          }}
                        />
                        <div className="flex flex-col min-w-0">
                          <h3 className="text-sm font-bold text-dc-ink truncate">
                            {ing.name}
                          </h3>
                          <span className="text-xs text-dc-ink-muted">
                            Stock: <strong className="text-dc-ink font-mono">{currentStock} {ing.purchasePackageUnit}</strong>{' '}
                            (Mín: {minStock} {ing.purchasePackageUnit})
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-1 shrink-0">
                        {(expAlert.status === 'expired' || expAlert.status === 'expiring_soon') && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              expAlert.status === 'expired'
                                ? 'bg-dc-danger-bg text-dc-danger-text border border-dc-danger-border'
                                : 'bg-amber-100 text-amber-900 border border-amber-300'
                            }`}
                            title={`Vencimiento: ${expAlert.date}`}
                          >
                            {expAlert.status === 'expired'
                              ? 'Vencido'
                              : expAlert.daysLeft === 0
                              ? 'Vence hoy'
                              : `Vence en ${expAlert.daysLeft}d`}
                          </span>
                        )}
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            status === 'critico'
                              ? 'bg-dc-danger-bg text-dc-danger-text'
                              : status === 'por_agotar'
                              ? 'bg-dc-warn-bg text-dc-accent'
                              : 'bg-dc-ok-bg text-dc-ok-text'
                          }`}
                        >
                          {status === 'critico'
                            ? 'Crítico'
                            : status === 'por_agotar'
                            ? 'Por agotar'
                            : 'Óptimo'}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingIngredient(ing);
                            setIsModalOpen(true);
                          }}
                          title="Editar insumo"
                          className="w-7 h-7 rounded-full flex items-center justify-center text-dc-ink-muted hover:text-dc-accent hover:bg-dc-input transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setIngredientToDelete(ing)}
                          title="Eliminar insumo"
                          className="w-7 h-7 rounded-full flex items-center justify-center text-dc-ink-subtle hover:text-dc-danger-text hover:bg-dc-danger-bg/70 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-dc-input overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          status === 'critico'
                            ? 'bg-dc-brand-soft'
                            : status === 'por_agotar'
                            ? 'bg-[#7A542E]'
                            : 'bg-[#6C855E]'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-xs text-dc-ink-muted">
                        Costo: <strong className="text-dc-ink font-mono">{formatCurrency(ing.purchaseCost, business.currencySymbol)} / {ing.purchasePackageQuantity} {ing.purchasePackageUnit}</strong>
                      </span>

                      <button
                        type="button"
                        onClick={() => handleRestockEntry(ing, currentStock, 1)}
                        className="h-8 px-3 rounded-xl bg-dc-input hover:bg-dc-input text-dc-ink text-xs font-semibold flex items-center gap-1 active:scale-95 transition-transform cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-dc-accent" />
                        <span>+ Reponer</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Sub-Tab 2: Lista de Reposición Detallada */}
      {subTab === 'reposicion' && (
        <div className="space-y-4">
          {shoppingListItems.length === 0 ? (
            <div className="bg-dc-ok-bg/40 border border-[#E1E4D8] rounded-2xl p-8 text-center space-y-2 shadow-xs">
              <CheckCircle2 className="w-10 h-10 text-dc-ok-icon mx-auto" />
              <h3 className="text-base font-bold text-dc-ok-text">
                ¡Inventario seguro! No tienes insumos por debajo del mínimo recomendado.
              </h3>
              <p className="text-xs text-dc-ok-icon">
                Todas tus materias primas tienen existencias suficientes para la producción.
              </p>
            </div>
          ) : (
            <div className="bg-dc-card rounded-2xl border border-dc-border shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-dc-card border-b border-dc-border text-dc-ink-muted font-bold uppercase text-[10px] tracking-wider">
                      <th className="py-3 px-4">Insumo</th>
                      <th className="py-3 px-4 text-right">Stock Actual</th>
                      <th className="py-3 px-4 text-right">Mínimo</th>
                      <th className="py-3 px-4 text-right">Faltante</th>
                      <th className="py-3 px-4 text-center">Compra Sugerida</th>
                      <th className="py-3 px-4 text-right">Costo Est.</th>
                      <th className="py-3 px-4 text-center">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8D2B5]/60">
                    {shoppingListItems.map((item) => {
                      const unit = item.ingredient.purchasePackageUnit;
                      return (
                        <tr key={item.ingredient.id} className="hover:bg-dc-card">
                          <td className="py-3 px-4">
                            <div className="font-bold text-dc-ink">
                              {item.ingredient.name}
                            </div>
                            <span className="text-[10px] text-dc-ink-muted">
                              {item.ingredient.category}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-dc-danger-text">
                            {item.currentStock} {unit}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-dc-ink-muted">
                            {item.minStockAlert} {unit}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-dc-accent">
                            {item.deficit} {unit}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="inline-block px-2.5 py-0.5 rounded-lg bg-dc-elevated text-dc-ink font-mono font-bold border border-dc-border">
                              {item.packagesNeeded} paq. &times; {item.ingredient.purchasePackageQuantity} {unit}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-dc-ink">
                            {formatCurrency(item.estimatedCost, business.currencySymbol)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                handleRestockEntry(
                                  item.ingredient,
                                  item.currentStock,
                                  item.packagesNeeded
                                )
                              }
                              className="px-3 py-1 rounded-lg bg-dc-brand hover:bg-dc-brand-hover text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
                            >
                              + Registrar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sub-Tab 3: Movimientos y Mermas */}
      {subTab === 'movimientos' && (
        <div className="space-y-4">
          <div className="bg-dc-card rounded-2xl border border-dc-border p-5 shadow-xs flex flex-col gap-3">
            <h3 className="text-sm font-bold text-dc-ink">
              Movimientos Recientes de Almacén
            </h3>
            <p className="text-xs text-dc-ink-muted">
              Historial de lotes producidos (salida de insumos) y registros de mermas técnicas.
            </p>

            <div className="space-y-2 pt-2">
              {batches.slice(0, 8).map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-dc-card border border-dc-border text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-dc-input text-dc-accent flex items-center justify-center font-bold">
                      <ArrowDownRight className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-dc-ink">
                        Producción de {b.productName} ({b.batchCode})
                      </p>
                      <p className="text-[10px] text-dc-ink-muted">
                        {b.date} &bull; {b.totalUnitsProduced} unidades horneadas
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-dc-accent">
                    -{formatCurrency(b.totalSuppliesCost, business.currencySymbol)}
                  </span>
                </div>
              ))}

              {ingredientWastes.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-dc-danger-bg/60 border border-red-100 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-red-100 text-dc-danger-text flex items-center justify-center font-bold">
                      <Flame className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-dc-ink">
                        Merma: {w.itemName} ({w.quantity} {w.unit})
                      </p>
                      <p className="text-[10px] text-dc-danger-text">
                        {w.date} &bull; Motivo: {w.reason}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-dc-danger-text">
                    -{formatCurrency(w.directCostLost, business.currencySymbol)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal para Crear / Editar Insumo */}
      {isModalOpen && (
        <IngredientFormModal
          isOpen={isModalOpen}
          editingIngredient={editingIngredient}
          business={business}
          onClose={() => {
            setIsModalOpen(false);
            setEditingIngredient(null);
          }}
          onSave={async (ing) => {
            const ok = await onSaveIngredient(ing);
            if (ok === false) return false;
            setIsModalOpen(false);
            setEditingIngredient(null);
            return ok;
          }}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(ingredientToDelete)}
        title="Eliminar insumo del inventario"
        description={(() => {
          if (!ingredientToDelete) return '';
          const referencingRecipes = products.filter((p) =>
            p.ingredients.some((ri) => ri.ingredientId === ingredientToDelete.id)
          );
          if (referencingRecipes.length > 0) {
            return `⚠️ "${ingredientToDelete.name}" se utiliza actualmente en ${referencingRecipes.length} receta(s) (${referencingRecipes
              .slice(0, 3)
              .map((p) => p.name)
              .join(', ')}). Si lo eliminas, no se descontará automáticamente al hornear futuros lotes. ¿Deseas eliminarlo de todas formas?`;
          }
          return `¿Seguro que deseas eliminar "${ingredientToDelete.name}" del catálogo de materias primas?`;
        })()}
        confirmLabel="Sí, eliminar insumo"
        variant={
          ingredientToDelete &&
          products.some((p) => p.ingredients.some((ri) => ri.ingredientId === ingredientToDelete.id))
            ? 'warning'
            : 'danger'
        }
        onConfirm={() => {
          if (ingredientToDelete) {
            onDeleteIngredient(ingredientToDelete.id);
          }
        }}
        onCancel={() => setIngredientToDelete(null)}
      />
    </div>
  );
};
