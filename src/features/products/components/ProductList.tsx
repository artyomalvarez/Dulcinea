import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronUp,
  Scale,
  FileText,
  Timer,
  Calculator,
  Layers,
  Sparkles,
  TrendingUp,
  Wheat,
} from 'lucide-react';
import { BusinessProfile, Product } from '../../../entities';
import {
  formatCurrency,
  formatPercent,
  CostCalculator,
} from '../../../shared/lib';
import { RecipeBookPdfModal } from './RecipeBookPdfModal';
import { ConfirmDialog, PRODUCT_FALLBACK_SVG } from '../../../shared/ui';

interface ProductListProps {
  products: Product[];
  onOpenCreateModal: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onMakeBatch: (product: Product) => void;
  onOpenBakerConversion?: (product: Product, mode?: 'factor' | 'bakers' | 'units') => void;
  business: BusinessProfile;
}

const DEFAULT_IMAGES = [
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDkEAoV1ST2Ou88lL7eKiBHhsVHO936xJ8AtiAfld7qezUfnQcnuXZ3ZnXAcOrUGXvoRDoe1UD4Lv4qCuG4mWvugdNP-LjVNC4I5fUl40yBlZ6kSL06tJYKUP5tfN6l1hVJrZQpAtbFHVqCz0_QiDhDEjc7Fh_uFMvdx-hes5kuko25fACR0f2EUZc61B-Iz_Vf0-F3au4YMhXz04nYxHuVolyYfG0HlHkdS_VEtyA',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuB49pYUEwCBpW0PmVRmSOX49necTaZ2bJJMJJ_fawA1T8Lyk0IS4UF9hENZ1QfEYVU4AEom_Khxevj5Yxe4SVwTxpSQlmrxAtJFzZRf2QpdHDgsJGvAmqThdWyN4Tu4-oaVXxHlqUNpF-NKkylQmFy3r0R31xCZwqXEyukO8tWIVvNoyYcrhKYolsNeLSwjDPndKiGLWK8Uloeyj_ztEfxO6MLElMVr1IrsVvaMCmY',
  'https://images.unsplash.com/photo-1549903072-7e6e0bedb7fb?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80',
];

export const ProductList: React.FC<ProductListProps> = ({
  products,
  onOpenCreateModal,
  onEditProduct,
  onDeleteProduct,
  onMakeBatch,
  onOpenBakerConversion,
  business,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('todas');
  const [expandedRecipeId, setExpandedRecipeId] = useState<string | null>(null);
  const [isRecipeBookOpen, setIsRecipeBookOpen] = useState(false);
  const [targetMargin, setTargetMargin] = useState<number>(70);
  const [selectedSimulatorProductId, setSelectedSimulatorProductId] = useState<string>('');
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  // Collect distinct categories from actual products
  const categories = useMemo(() => {
    const cats = new Set<string>();
    products.forEach((p) => {
      if (p.category) cats.add(p.category);
    });
    return ['todas', ...Array.from(cats)];
  }, [products]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesCat = selectedCategory === 'todas' || p.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [products, searchTerm, selectedCategory]);

  // Overall catalog metrics
  const catalogMetrics = useMemo(() => {
    if (products.length === 0) {
      return { totalActive: 0, avgMargin: 0, avgCost: 0 };
    }
    let totalMargin = 0;
    let totalCost = 0;
    products.forEach((p) => {
      const m = CostCalculator.calculateProductMetrics(p);
      totalMargin += m.profitMarginPercent;
      totalCost += m.costPerUnit;
    });
    return {
      totalActive: products.length,
      avgMargin: totalMargin / products.length,
      avgCost: totalCost / products.length,
    };
  }, [products]);

  // Simulator calculation
  const simulatorProduct = useMemo(() => {
    if (selectedSimulatorProductId) {
      return products.find((p) => p.id === selectedSimulatorProductId) ?? products[0];
    }
    return products[0];
  }, [products, selectedSimulatorProductId]);

  const simulatorCost = useMemo(() => {
    if (!simulatorProduct) return 1420;
    const m = CostCalculator.calculateProductMetrics(simulatorProduct);
    return m.costPerUnit > 0 ? m.costPerUnit : 1420;
  }, [simulatorProduct]);

  const simulatorPrice = useMemo(() => {
    const marginDec = targetMargin / 100;
    if (marginDec >= 1) return simulatorCost * 2;
    const raw = simulatorCost / (1 - marginDec);
    return Math.round(raw / 50) * 50;
  }, [simulatorCost, targetMargin]);

  const simulatorMultiplier = useMemo(() => {
    if (simulatorCost === 0) return '0.00';
    return (simulatorPrice / simulatorCost).toFixed(2);
  }, [simulatorPrice, simulatorCost]);

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto">
      {/* Encabezado de la Vista */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F4EDE3] tracking-tight">
              Recetario &amp; Costeo
            </h1>
            <p className="text-sm text-[#A5A798]">
              Cálculo de márgenes, rendimiento y costo unitario exacto por porción
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsRecipeBookOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1E1E23] hover:bg-[#1E1E23] text-[#F4EDE3] font-semibold text-xs sm:text-sm shadow-xs transition-transform active:scale-95 cursor-pointer"
              title="Exportar catálogo en PDF"
            >
              <FileText className="w-4 h-4 text-[#E8D2B5]" />
              <span>PDF Recetario</span>
            </button>
          </div>
        </div>

        {/* Barra de Búsqueda y Botón Acción Primaria */}
        <div className="flex items-center gap-2.5 pt-1">
          <div className="flex-1 flex items-center bg-[#1E1E23] px-3.5 py-2.5 rounded-xl text-[#F4EDE3] shadow-inner">
            <Search className="w-4 h-4 text-[#8E9082] mr-2 shrink-0" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar receta, tarta o masa..."
              className="w-full bg-transparent border-none outline-hidden text-sm text-[#F4EDE3] placeholder:text-[#8E9082]"
            />
          </div>

          <button
            onClick={onOpenCreateModal}
            className="h-11 px-4 sm:px-5 rounded-xl bg-[#590907] hover:bg-[#74120F] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Receta</span>
          </button>
        </div>
      </section>

      {/* Resumen Métrico de Costeo del Obrador */}
      <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="flex flex-col p-3.5 rounded-2xl bg-[#141417] border border-[#2D2E27] shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <Layers className="w-4 h-4 text-[#E8D2B5]" />
            <span className="text-[10px] font-bold text-[#9FBE95] uppercase">Activas</span>
          </div>
          <span className="text-xl sm:text-2xl font-black text-[#F4EDE3] leading-tight">
            {catalogMetrics.totalActive}
          </span>
          <span className="text-[10px] sm:text-xs text-[#A5A798]">fórmulas vivas</span>
        </div>

        <div className="flex flex-col p-3.5 rounded-2xl bg-[#141417] border border-[#2D2E27] shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <TrendingUp className="w-4 h-4 text-[#9FBE95]" />
            <span className="px-1.5 py-0.5 rounded-full bg-[#1B261C] text-[#B5D1AA] text-[9px] font-extrabold">
              {catalogMetrics.avgMargin >= 60 ? '>60%' : 'Objetivo'}
            </span>
          </div>
          <span className="text-xl sm:text-2xl font-black text-[#9FBE95] leading-tight">
            {formatPercent(catalogMetrics.avgMargin)}
          </span>
          <span className="text-[10px] sm:text-xs text-[#A5A798]">margen prom.</span>
        </div>

        <div className="flex flex-col p-3.5 rounded-2xl bg-[#141417] border border-[#2D2E27] shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <Sparkles className="w-4 h-4 text-[#E8D2B5]" />
            <span className="text-[10px] font-bold text-[#E8D2B5]">
              {business.currencySymbol || 'COP'}
            </span>
          </div>
          <span className="text-base sm:text-2xl font-black text-[#F4EDE3] leading-tight font-mono">
            {formatCurrency(catalogMetrics.avgCost, business.currencySymbol)}
          </span>
          <span className="text-[10px] sm:text-xs text-[#A5A798]">costo prom./ud</span>
        </div>
      </section>

      {/* Chips de Categoría Horizontales */}
      <section className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat;
          const count = cat === 'todas'
            ? products.length
            : products.filter((p) => p.category === cat).length;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                isSelected
                  ? 'bg-[#590907] text-white shadow-xs'
                  : 'bg-[#1C1C20] text-[#A5A798] hover:text-[#F4EDE3] border border-[#2D2E27]'
              }`}
            >
              {cat === 'todas' ? `Todas (${count})` : `${cat} (${count})`}
            </button>
          );
        })}
      </section>

      {/* Lista de Recetas y Desglose de Costos */}
      {filtered.length === 0 ? (
        <div className="bg-[#141417] rounded-2xl border border-[#2D2E27] p-10 text-center text-[#A5A798] space-y-3 shadow-xs">
          <Layers className="w-10 h-10 mx-auto text-[#8E9082]" />
          <p className="text-sm font-medium">No se encontraron recetas en esta categoría.</p>
          <button
            onClick={onOpenCreateModal}
            className="px-4 py-2 rounded-xl bg-[#590907] text-white font-bold text-xs hover:bg-[#74120F] transition-all cursor-pointer"
          >
            Crear primera receta
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((product, idx) => {
            const metrics = CostCalculator.calculateProductMetrics(product);
            const isHealthy = metrics.profitMarginPercent >= 60;
            const isExpanded = expandedRecipeId === product.id;
            const imgUrl = product.imageUrl || DEFAULT_IMAGES[idx % DEFAULT_IMAGES.length] || PRODUCT_FALLBACK_SVG;

            // Estimate cost structure breakdown
            const ingredientPct = 70;
            const laborPct = 20;
            const packagingPct = 10;

            return (
              <article
                key={product.id}
                className="flex flex-col bg-[#141417] rounded-2xl p-4 border border-[#2D2E27] shadow-xs gap-3 relative hover:shadow-md transition-shadow"
              >
                {/* Header card with photo and tags */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex gap-3">
                    <div className="w-16 h-16 rounded-xl bg-[#1E1E23] overflow-hidden shrink-0 shadow-inner">
                      <img
                        src={imgUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = PRODUCT_FALLBACK_SVG;
                        }}
                      />
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full bg-[#1E1E23] text-[#D4B896] text-[10px] font-bold">
                          {product.category || 'Repostería'}
                        </span>
                        <span className="text-[11px] text-[#A5A798]">
                          {product.batchYieldUnits} {product.yieldUnitName} / lote
                        </span>
                      </div>
                      <h2 className="text-base font-bold text-[#F4EDE3] leading-tight">
                        {product.name}
                      </h2>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onEditProduct(product)}
                      title="Editar receta y costeo"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[#A5A798] hover:text-[#E8D2B5] hover:bg-[#1F1F24]/80 transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setProductToDelete(product)}
                      title="Eliminar receta"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[#A5A798] hover:text-[#F29B99] hover:bg-[#2B1212] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Métricas Clave de Costeo */}
                <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-[#141417] border border-[#2D2E27]">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-[#A5A798] uppercase font-semibold">Costo Unitario</span>
                    <span className="text-sm font-bold text-[#F4EDE3] font-mono tracking-tight">
                      {formatCurrency(metrics.costPerUnit, business.currencySymbol)}
                    </span>
                    <span className="text-[11px] text-[#A5A798] mt-0.5">
                      Lote: {formatCurrency(metrics.totalBatchCost, business.currencySymbol)}
                    </span>
                  </div>

                  <div className="flex flex-col">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-[#A5A798] uppercase font-semibold">Venta Sugerida</span>
                      <span
                        className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                          isHealthy
                            ? 'bg-[#1B261C] text-[#B5D1AA]'
                            : 'bg-[#1E1E23] text-[#D4B896]'
                        }`}
                      >
                        {formatPercent(metrics.profitMarginPercent)}
                      </span>
                    </div>
                    <span className="text-sm font-bold text-[#E8D2B5] font-mono tracking-tight">
                      {formatCurrency(product.sellingPrice, business.currencySymbol)}
                    </span>
                    <span
                      className={`text-[11px] font-semibold mt-0.5 ${
                        isHealthy ? 'text-[#9FBE95]' : 'text-[#E8D2B5]'
                      }`}
                    >
                      {isHealthy ? 'Margen excelente' : 'Revisar margen'}
                    </span>
                  </div>
                </div>

                {/* Barra de Desglose de Estructura de Costo */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center text-[#A5A798] text-[11px]">
                    <span>Estructura de costos estimada</span>
                    <span className="text-[#F4EDE3] font-medium font-mono">
                      Ingr {ingredientPct}% • M.O. {laborPct}% • Emp {packagingPct}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#1E1E23] overflow-hidden flex">
                    <div
                      className="bg-[#590907] h-full"
                      style={{ width: `${ingredientPct}%` }}
                      title="Ingredientes directos"
                    />
                    <div
                      className="bg-[#1E1E23] h-full"
                      style={{ width: `${laborPct}%` }}
                      title="Mano de obra y servicios"
                    />
                    <div
                      className="bg-[#6C855E] h-full"
                      style={{ width: `${packagingPct}%` }}
                      title="Empaque"
                    />
                  </div>
                </div>

                {/* Ingredientes colapsables */}
                {product.ingredients && product.ingredients.length > 0 && (
                  <div className="border-t border-[#2D2E27] pt-2">
                    <button
                      onClick={() => setExpandedRecipeId(isExpanded ? null : product.id)}
                      className="w-full flex items-center justify-between text-xs text-[#A5A798] hover:text-[#E8D2B5] font-semibold py-1 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <Scale className="w-3.5 h-3.5 text-[#E8D2B5]" />
                        <span>{isExpanded ? 'Ocultar ingredientes' : `Ver ${product.ingredients.length} insumos de la fórmula`}</span>
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {isExpanded && (
                      <div className="mt-2 space-y-1.5 bg-[#141417] p-2.5 rounded-xl border border-[#2D2E27]">
                        {product.ingredients.map((ing, ingIdx) => (
                          <div
                            key={ing.ingredientId || ingIdx}
                            className="flex items-center justify-between text-[11px] text-[#F4EDE3]"
                          >
                            <span className="font-medium">{ing.name}</span>
                            <span className="text-[#A5A798] font-mono">
                              {ing.quantity} {ing.recipeUnit} &bull; {formatCurrency(ing.calculatedCost, business.currencySymbol)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Acciones de Tarjeta */}
                <div className="flex items-center gap-2 pt-1 mt-auto">
                  <button
                    onClick={() => onMakeBatch(product)}
                    className="flex-1 h-10 rounded-xl bg-[#590907] hover:bg-[#74120F] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 shadow-xs active:scale-98 transition-all cursor-pointer"
                  >
                    <Timer className="w-4 h-4" />
                    <span>+ Hornear Lote</span>
                  </button>
                  {onOpenBakerConversion && (
                    <button
                      type="button"
                      onClick={() => onOpenBakerConversion(product, 'factor')}
                      title="Calcular Factor de Conversión y % Panadero"
                      className="px-2.5 h-10 rounded-xl bg-[#1C1C20] hover:bg-[#1E1E23] text-[#E8D2B5] border border-[#2D2E27] text-xs font-semibold flex items-center justify-center gap-1 active:scale-98 transition-all cursor-pointer"
                    >
                      <Wheat className="w-3.5 h-3.5 text-[#E8D2B5]" />
                      <span className="hidden sm:inline">Escalar</span>
                    </button>
                  )}
                  <button
                    onClick={() => onEditProduct(product)}
                    className="px-3.5 h-10 rounded-xl bg-[#1E1E23] hover:bg-[#1E1E23] text-[#F4EDE3] text-xs font-semibold flex items-center justify-center gap-1 active:scale-98 transition-all cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-[#E8D2B5]" />
                    <span>Costeo</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Widget: Simulador de Markup Rápido */}
      <section className="bg-[#141417] rounded-2xl p-4 sm:p-5 border border-[#2D2E27] shadow-xs flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-[#E8D2B5]" />
            <h3 className="text-base font-bold text-[#F4EDE3]">Simulador de Markup Rápido</h3>
          </div>
          <span className="text-xs text-[#A5A798] font-medium">Vitrina &amp; Salón</span>
        </div>

        <p className="text-xs text-[#A5A798]">
          Ajusta el margen objetivo sobre ventas para recalcular en tiempo real el precio de vitrina sugerido según el costo de la receta:
        </p>

        {/* Selector de producto para simular si hay varios */}
        {products.length > 1 && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#A5A798] font-medium shrink-0">Receta de prueba:</span>
            <select
              value={selectedSimulatorProductId || (simulatorProduct ? simulatorProduct.id : '')}
              onChange={(e) => setSelectedSimulatorProductId(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#141417] border border-[#2D2E27] text-xs text-[#F4EDE3] font-semibold outline-hidden cursor-pointer"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-2.5 pt-1">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs sm:text-sm text-[#F4EDE3] font-semibold">Margen objetivo:</span>
            <div className="flex items-center gap-2">
              {[50, 60, 70, 75, 80].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTargetMargin(m)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    targetMargin === m
                      ? 'bg-[#590907] text-white shadow-xs'
                      : 'bg-[#1C1C20] text-[#A5A798] hover:text-[#F4EDE3] border border-[#2D2E27]'
                  }`}
                >
                  {m}%
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between bg-[#141417] p-3.5 rounded-xl border border-[#2D2E27] shadow-inner">
            <div className="flex flex-col">
              <span className="text-[10px] text-[#A5A798] uppercase font-mono font-semibold">
                EJEMPLO {simulatorProduct?.name?.toUpperCase() || 'PRODUCTO'} (Costo: {formatCurrency(simulatorCost, business.currencySymbol)})
              </span>
              <span className="text-xs sm:text-sm text-[#F4EDE3] font-medium mt-0.5">
                Precio Vitrina Sugerido:
              </span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-lg sm:text-xl font-black text-[#E8D2B5] font-mono tracking-tight">
                {formatCurrency(simulatorPrice, business.currencySymbol)}
              </span>
              <span className="text-[11px] font-bold text-[#9FBE95]">
                Multiplicador: {simulatorMultiplier}x
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Recipe Book PDF Modal */}
      {isRecipeBookOpen && (
        <RecipeBookPdfModal
          isOpen={isRecipeBookOpen}
          onClose={() => setIsRecipeBookOpen(false)}
          products={products}
          business={business}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(productToDelete)}
        title="Eliminar receta del catálogo"
        description={`¿Deseas eliminar la fórmula "${productToDelete?.name || ''}"? Los lotes horneados y ventas históricas se conservarán.`}
        confirmLabel="Sí, eliminar receta"
        variant="danger"
        onConfirm={() => {
          if (productToDelete) {
            onDeleteProduct(productToDelete.id);
          }
        }}
        onCancel={() => setProductToDelete(null)}
      />
    </div>
  );
};
