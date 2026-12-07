import React, { useState, useMemo, useEffect } from 'react';
import { toast } from 'sonner';
import {
  X,
  Wheat,
  Scale,
  Sparkles,
  Layers,
  Check,
  Copy,
  Flame,
  ArrowRight,
  Info,
  AlertTriangle,
  Plus,
  Minus,
  CheckCircle2,
  ChefHat,
  Calculator,
} from 'lucide-react';
import { BusinessProfile, Product, RecipeIngredient } from '../../../entities';
import {
  BakerMathService,
  ScaledIngredientItem,
  INGREDIENT_DENSITIES,
  formatCurrency,
} from '../../../shared/lib';
import { useModalA11y } from '../../../shared/ui';

export interface BakerConversionModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  initialProduct?: Product | null;
  initialMode?: 'factor' | 'bakers' | 'units';
  business: BusinessProfile;
  onStartBatchWithScaled?: (product: Product, targetYield: number) => void;
}

export const BakerConversionModal: React.FC<BakerConversionModalProps> = ({
  isOpen,
  onClose,
  products,
  initialProduct,
  initialMode = 'factor',
  business,
  onStartBatchWithScaled,
}) => {
  const [activeTab, setActiveTab] = useState<'factor' | 'bakers' | 'units'>(initialMode);
  const [selectedProductId, setSelectedProductId] = useState<string>('');

  // Tab 1: Factor state
  const [targetYield, setTargetYield] = useState<number>(30);
  const [trayCapacity, setTrayCapacity] = useState<number>(12);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});

  // Tab 2: Bakers percentage state
  const [bakersMode, setBakersMode] = useState<'byFlour' | 'byTotal'>('byFlour');
  const [customFlourWeight, setCustomFlourWeight] = useState<number>(800);
  const [customTotalDoughWeight, setCustomTotalDoughWeight] = useState<number>(1344);

  // Tab 3: Unit converter & Yield state
  const [convertAmount, setConvertAmount] = useState<number>(2);
  const [convertUnit, setConvertUnit] = useState<'taza' | 'cda' | 'cdta' | 'oz' | 'lb'>('taza');
  const [convertIngredient, setConvertIngredient] = useState<string>('harina');

  const [rawDoughGrams, setRawDoughGrams] = useState<number>(1000);
  const [bakeLossPercent, setBakeLossPercent] = useState<number>(10);
  const [portionWeightGrams, setPortionWeightGrams] = useState<number>(50);

  // Sync initial product and mode
  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialMode);
    setCheckedIngredients({});

    if (initialProduct) {
      setSelectedProductId(initialProduct.id);
      setTargetYield(Math.round((initialProduct.batchYieldUnits || 12) * 2.5));
    } else if (products.length > 0 && products[0]) {
      const first = products[0];
      setSelectedProductId(first.id);
      setTargetYield(Math.round((first.batchYieldUnits || 12) * 2));
    }
  }, [isOpen, initialProduct, initialMode, products]);

  const selectedProduct = useMemo(() => {
    return products.find((p) => p.id === selectedProductId) || products[0];
  }, [products, selectedProductId]);

  const baseYield = selectedProduct?.batchYieldUnits || 12;

  // 1. Factor calculation
  const factor = useMemo(() => {
    return BakerMathService.calculateFactor(baseYield, targetYield);
  }, [baseYield, targetYield]);

  // Scaled ingredients
  const scaledItems: ScaledIngredientItem[] = useMemo(() => {
    if (!selectedProduct) return [];
    return BakerMathService.scaleIngredients(selectedProduct.ingredients, factor);
  }, [selectedProduct, factor]);

  // 2. Baker's percentage formula
  const bakerFormula = useMemo(() => {
    if (!selectedProduct || selectedProduct.ingredients.length === 0) {
      // Default formula if product has no ingredients
      return BakerMathService.calculateBakersFormula([
        { name: 'Harina de Trigo', quantityGrams: 500 },
        { name: 'Agua tibia', quantityGrams: 325 },
        { name: 'Sal marina', quantityGrams: 10 },
        { name: 'Levadura seca', quantityGrams: 5 },
      ]);
    }

    const itemsInGrams = selectedProduct.ingredients.map((ing) => {
      let g = ing.quantity;
      if (ing.recipeUnit === 'kg') g = ing.quantity * 1000;
      else if (ing.recipeUnit === 'pza') g = ing.quantity * 50; // huevo aprox
      return {
        name: ing.name,
        quantityGrams: g,
      };
    });

    return BakerMathService.calculateBakersFormula(itemsInGrams);
  }, [selectedProduct]);

  // Scaled baker's formula
  const scaledBakersItems = useMemo(() => {
    if (bakersMode === 'byFlour') {
      return BakerMathService.scaleByFlourWeight(bakerFormula.items, customFlourWeight);
    } else {
      const res = BakerMathService.scaleByTotalDoughWeight(
        bakerFormula.items,
        customTotalDoughWeight
      );
      return res.items;
    }
  }, [bakersMode, bakerFormula, customFlourWeight, customTotalDoughWeight]);

  // Alerts
  const bakingAlerts = useMemo(() => {
    return BakerMathService.getBakingAlerts({
      factor,
      hydrationPercent: bakerFormula.hydrationPercent,
      saltPercent: bakerFormula.saltPercent,
      realPortions: targetYield,
      trayCapacity,
    });
  }, [factor, bakerFormula, targetYield, trayCapacity]);

  // 3. Unit conversion
  const convertedGrams = useMemo(() => {
    return BakerMathService.convertToGrams(convertAmount, convertUnit, convertIngredient);
  }, [convertAmount, convertUnit, convertIngredient]);

  // Real baking yield
  const bakingYield = useMemo(() => {
    return BakerMathService.calculateBakingYield(
      rawDoughGrams,
      bakeLossPercent,
      portionWeightGrams
    );
  }, [rawDoughGrams, bakeLossPercent, portionWeightGrams]);

  const toggleCheckIngredient = (id: string) => {
    setCheckedIngredients((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleCopyScaleSheet = () => {
    if (!selectedProduct) return;
    let text = `HOJA DE PESAJE EN MESA (MISE EN PLACE) - ${business.businessName || 'Dulcinea'}\n`;
    text += `Receta: ${selectedProduct.name}\n`;
    text += `Rendimiento: ${targetYield} ${selectedProduct.yieldUnitName} (Base: ${baseYield} | Factor: ${factor}x)\n`;
    text += `--------------------------------------------------\n`;
    scaledItems.forEach((it, idx) => {
      text += `${idx + 1}. [ ] ${it.name}: ${it.scaledQuantity} ${it.unit}`;
      if (it.isEgg && it.eggWeightEquivalentGrams) {
        text += ` (~${it.eggWeightEquivalentGrams} g)`;
      }
      text += `\n`;
    });
    text += `--------------------------------------------------\n`;
    text += `Bandejas estimadas: ${Math.ceil(targetYield / (trayCapacity || 1))} de ${trayCapacity} uds.\n`;

    navigator.clipboard.writeText(text);
    toast.success('Hoja de pesaje copiada al portapapeles.');
  };

  useModalA11y(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-dc-card rounded-3xl max-w-2xl w-full my-auto shadow-2xl border border-dc-border overflow-hidden flex flex-col max-h-[95vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Header */}
        <div className="p-4 sm:p-5 pb-3 border-b border-dc-border flex items-center justify-between bg-dc-card shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-dc-sidebar-btn border border-dc-border/40 flex items-center justify-center text-[#DEC29F] shadow-sm shrink-0">
              <Wheat className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-dc-ink tracking-tight">
                  Balanza Panadera &amp; Conversión
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-dc-input/70 text-dc-accent-ochre text-[10px] font-bold">
                  Escandallo Vivo
                </span>
              </div>
              <p className="text-xs text-dc-ink-muted">
                Factor de escala, porcentaje panadero (100% harina) y control de pesaje.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-dc-ink-muted hover:text-dc-danger-text hover:bg-dc-input transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Horizontal Mode Tabs */}
        <div className="flex items-center bg-dc-elevated p-1.5 border-b border-dc-border gap-1 overflow-x-auto shrink-0 no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('factor')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'factor'
                ? 'bg-dc-brand text-white shadow-xs'
                : 'text-dc-ink-muted hover:text-dc-ink'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>1. Factor de Conversión</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bakers')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'bakers'
                ? 'bg-dc-brand text-white shadow-xs'
                : 'text-dc-ink-muted hover:text-dc-ink'
            }`}
          >
            <Wheat className="w-4 h-4" />
            <span>2. % Panadero (100%)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('units')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'units'
                ? 'bg-dc-brand text-white shadow-xs'
                : 'text-dc-ink-muted hover:text-dc-ink'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>3. Equivalencias &amp; Merma</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* TAB 1: FACTOR DE CONVERSIÓN */}
          {activeTab === 'factor' && (
            <div className="space-y-4">
              {/* Selector de Receta */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-dc-card p-3.5 rounded-2xl border border-dc-border shadow-xs">
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] uppercase font-bold text-dc-ink-muted block">
                    Receta base del catálogo
                  </span>
                  <select
                    value={selectedProductId}
                    onChange={(e) => {
                      setSelectedProductId(e.target.value);
                      const p = products.find((x) => x.id === e.target.value);
                      if (p) setTargetYield(Math.round((p.batchYieldUnits || 12) * 2));
                    }}
                    className="w-full mt-1 px-3 py-1.5 bg-dc-card border border-dc-border rounded-xl text-xs font-bold text-dc-ink outline-hidden cursor-pointer"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Rinde: {p.batchYieldUnits} {p.yieldUnitName})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 bg-dc-card p-2 rounded-xl border border-dc-border">
                  <div className="text-right">
                    <span className="text-[10px] text-dc-ink-muted block">Original</span>
                    <span className="text-xs font-mono font-bold text-dc-ink">
                      {baseYield} {selectedProduct?.yieldUnitName}
                    </span>
                  </div>
                </div>
              </div>

              {/* Caja de Cálculo del Factor */}
              <div className="bg-dc-input/40 border border-dc-border p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#7A542E] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                    {factor}x
                  </div>
                  <div>
                    <span className="text-xs font-bold text-dc-accent block">
                      Factor de Conversión: {factor}
                    </span>
                    <span className="text-[11px] text-dc-accent-ochre">
                      Fórmula: {targetYield} deseados &divide; {baseYield} originales = {factor}
                    </span>
                  </div>
                </div>

                {/* Control Táctil de Porciones Deseadas */}
                <div className="flex items-center gap-2 bg-dc-card px-3 py-1.5 rounded-xl border border-dc-border shadow-xs">
                  <button
                    type="button"
                    onClick={() => setTargetYield(Math.max(1, targetYield - 5))}
                    className="w-7 h-7 rounded-lg bg-dc-card text-dc-ink hover:bg-dc-input flex items-center justify-center font-bold active:scale-95 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>

                  <div className="text-center px-1">
                    <span className="text-[9px] uppercase font-bold text-dc-ink-muted block">
                      Meta hoy
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={targetYield}
                      onChange={(e) => setTargetYield(Math.max(1, Number(e.target.value)))}
                      className="w-16 text-center text-sm font-black text-dc-accent font-mono outline-hidden bg-transparent"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setTargetYield(targetYield + 5)}
                    className="w-7 h-7 rounded-lg bg-dc-brand text-white flex items-center justify-center font-bold active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Hoja de Pesaje en Mesa (Mise en place) */}
              <div className="bg-dc-card rounded-2xl border border-dc-border shadow-xs overflow-hidden">
                <div className="p-3.5 bg-dc-card border-b border-dc-border flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ChefHat className="w-4 h-4 text-dc-accent" />
                    <h3 className="text-xs font-bold text-dc-ink">
                      Hoja de Pesaje en Mesa (Mise en Place)
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyScaleSheet}
                    className="px-2.5 py-1 rounded-lg bg-dc-card border border-dc-border text-[11px] font-bold text-dc-ink hover:bg-dc-card flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Copy className="w-3 h-3 text-dc-accent" />
                    <span>Copiar Lista</span>
                  </button>
                </div>

                <div className="divide-y divide-[#E8D2B5]/60 text-xs">
                  {scaledItems.map((item, idx) => {
                    const isChecked = checkedIngredients[item.ingredientId || String(idx)];
                    return (
                      <div
                        key={item.ingredientId || idx}
                        onClick={() => toggleCheckIngredient(item.ingredientId || String(idx))}
                        className={`p-3 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                          isChecked ? 'bg-emerald-50/50' : 'hover:bg-dc-card'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                              isChecked
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-[#75776A]/40 bg-dc-card'
                            }`}
                          >
                            {isChecked && <Check className="w-3.5 h-3.5" />}
                          </div>

                          <div>
                            <span
                              className={`font-semibold text-xs block truncate ${
                                isChecked ? 'line-through text-stone-400' : 'text-dc-ink'
                              }`}
                            >
                              {item.name}
                            </span>
                            <span className="text-[10px] text-dc-ink-muted font-mono">
                              Original: {item.originalQuantity} {item.unit} &bull; Cuenta:{' '}
                              {item.originalQuantity} &times; {factor}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-sm font-black text-dc-accent font-mono">
                            {item.scaledQuantity} {item.unit}
                          </span>
                          {item.isEgg && item.eggWeightEquivalentGrams && (
                            <span className="block text-[10px] text-dc-ok-icon font-mono font-semibold">
                              ~{item.eggWeightEquivalentGrams} g (balanza)
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Alertas de Horneado y Capacidad */}
              {bakingAlerts.length > 0 && (
                <div className="space-y-2">
                  {bakingAlerts.map((alt, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs ${
                        alt.type === 'warning'
                          ? 'bg-dc-danger-bg/40 border-[#F5D9D8] text-[#3E0605]'
                          : 'bg-dc-ok-bg/30 border-[#E1E4D8] text-dc-ok-text'
                      }`}
                    >
                      <Info className="w-4 h-4 shrink-0 mt-0.5" />
                      <p className="leading-relaxed">{alt.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PORCENTAJE DE PANADERO */}
          {activeTab === 'bakers' && (
            <div className="space-y-4">
              {/* Explicación Concepto */}
              <div className="bg-dc-elevated p-3.5 rounded-2xl border border-dc-border text-xs text-dc-ink-muted space-y-1">
                <span className="font-bold text-dc-ink block">
                  Regla de Oro: La Harina siempre es el 100%
                </span>
                <p>
                  Todos los demás ingredientes se calculan como porcentaje del peso de la harina:{' '}
                  <span className="font-mono text-dc-accent font-bold">
                    % = (peso ingrediente &divide; peso harina) &times; 100
                  </span>
                </p>
              </div>

              {/* Indicadores Clave de Masa (Hidratación, Sal, Grasa) */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-2xl bg-dc-card border border-dc-border shadow-xs text-center">
                  <span className="text-[10px] uppercase font-bold text-dc-ink-muted block">
                    Hidratación (Agua)
                  </span>
                  <span className="text-xl font-black text-dc-accent font-mono">
                    {bakerFormula.hydrationPercent}%
                  </span>
                  <span className="text-[10px] text-dc-ok-icon block">
                    {bakerFormula.hydrationPercent > 70 ? 'Masa húmeda' : 'Masa estándar'}
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-dc-card border border-dc-border shadow-xs text-center">
                  <span className="text-[10px] uppercase font-bold text-dc-ink-muted block">Sal</span>
                  <span className="text-xl font-black text-dc-accent font-mono">
                    {bakerFormula.saltPercent}%
                  </span>
                  <span className="text-[10px] text-dc-ink-muted block">Recomendado: 2%</span>
                </div>

                <div className="p-3 rounded-2xl bg-dc-card border border-dc-border shadow-xs text-center">
                  <span className="text-[10px] uppercase font-bold text-dc-ink-muted block">
                    Masa Total Base
                  </span>
                  <span className="text-xl font-black text-dc-ink font-mono">
                    {bakerFormula.totalPercentage}%
                  </span>
                  <span className="text-[10px] text-dc-ink-muted block">
                    {bakerFormula.totalDoughWeightGrams} g
                  </span>
                </div>
              </div>

              {/* Selector de Modo de Escala: Por Harina vs Por Masa Total */}
              <div className="bg-dc-card p-4 rounded-2xl border border-dc-border shadow-xs space-y-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBakersMode('byFlour')}
                    className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      bakersMode === 'byFlour'
                        ? 'bg-dc-brand text-white'
                        : 'bg-dc-card text-dc-ink-muted border border-dc-border'
                    }`}
                  >
                    Escalar por Harina disponible
                  </button>

                  <button
                    type="button"
                    onClick={() => setBakersMode('byTotal')}
                    className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      bakersMode === 'byTotal'
                        ? 'bg-dc-brand text-white'
                        : 'bg-dc-card text-dc-ink-muted border border-dc-border'
                    }`}
                  >
                    Escalar por Masa Total deseada
                  </button>
                </div>

                {bakersMode === 'byFlour' ? (
                  <div className="flex items-center justify-between gap-3 p-3 bg-dc-card rounded-xl border border-dc-border">
                    <span className="text-xs font-bold text-dc-ink">
                      Peso de Harina a usar:
                    </span>
                    <div className="flex items-center gap-1.5 font-mono">
                      <input
                        type="number"
                        step={50}
                        value={customFlourWeight}
                        onChange={(e) => setCustomFlourWeight(Number(e.target.value))}
                        className="w-24 px-2.5 py-1 rounded-lg bg-dc-card border border-dc-border text-right font-bold text-sm text-dc-accent outline-hidden"
                      />
                      <span className="text-xs font-bold text-dc-ink-muted">gramos</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 p-3 bg-dc-card rounded-xl border border-dc-border">
                    <span className="text-xs font-bold text-dc-ink">
                      Masa total deseada (cruda):
                    </span>
                    <div className="flex items-center gap-1.5 font-mono">
                      <input
                        type="number"
                        step={100}
                        value={customTotalDoughWeight}
                        onChange={(e) => setCustomTotalDoughWeight(Number(e.target.value))}
                        className="w-24 px-2.5 py-1 rounded-lg bg-dc-card border border-dc-border text-right font-bold text-sm text-dc-accent outline-hidden"
                      />
                      <span className="text-xs font-bold text-dc-ink-muted">gramos</span>
                    </div>
                  </div>
                )}

                {/* Tabla de Resultados Escalados */}
                <div className="border border-dc-border rounded-xl overflow-hidden text-xs">
                  <div className="bg-dc-card p-2.5 border-b border-dc-border grid grid-cols-3 font-bold text-dc-ink-muted uppercase text-[10px]">
                    <span>Ingrediente</span>
                    <span className="text-center">% Panadero</span>
                    <span className="text-right">Peso Calculado</span>
                  </div>

                  <div className="divide-y divide-[#E8D2B5]/60">
                    {scaledBakersItems.map((it, idx) => (
                      <div
                        key={idx}
                        className={`p-2.5 grid grid-cols-3 items-center ${
                          it.percentage === 100 ? 'bg-dc-input/40 font-bold' : ''
                        }`}
                      >
                        <span className="text-dc-ink truncate">{it.name}</span>
                        <span className="text-center font-mono font-bold text-dc-accent">
                          {it.percentage}%
                        </span>
                        <span className="text-right font-mono font-bold text-dc-accent">
                          {it.weightGrams} g
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: EQUIVALENCIAS & RENDIMIENTO REAL */}
          {activeTab === 'units' && (
            <div className="space-y-4">
              {/* Conversor de Tazas a Gramos */}
              <div className="bg-dc-card p-4 rounded-2xl border border-dc-border shadow-xs space-y-3">
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-dc-accent" />
                  <h3 className="text-xs sm:text-sm font-bold text-dc-ink">
                    Conversor de Medidas Caseras a Gramos (Balanza)
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div>
                    <label className="text-[10px] font-bold text-dc-ink-muted uppercase block mb-1">
                      Cantidad
                    </label>
                    <input
                      type="number"
                      step={0.25}
                      value={convertAmount}
                      onChange={(e) => setConvertAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-dc-card border border-dc-border rounded-xl font-bold font-mono text-dc-ink outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-dc-ink-muted uppercase block mb-1">
                      Unidad original
                    </label>
                    <select
                      value={convertUnit}
                      onChange={(e) => setConvertUnit(e.target.value as any)}
                      className="w-full px-3 py-2 bg-dc-card border border-dc-border rounded-xl font-bold text-dc-ink outline-hidden cursor-pointer"
                    >
                      <option value="taza">Taza(s) estándar</option>
                      <option value="cda">Cucharada(s) sopera</option>
                      <option value="cdta">Cucharadita(s)</option>
                      <option value="oz">Onza(s) peso</option>
                      <option value="lb">Libra(s)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-dc-ink-muted uppercase block mb-1">
                      Tipo de ingrediente
                    </label>
                    <select
                      value={convertIngredient}
                      onChange={(e) => setConvertIngredient(e.target.value)}
                      className="w-full px-3 py-2 bg-dc-card border border-dc-border rounded-xl font-bold text-dc-ink outline-hidden cursor-pointer"
                    >
                      <option value="harina">Harina de Trigo (120g/taza)</option>
                      <option value="azucar">Azúcar Blanca (200g/taza)</option>
                      <option value="mantequilla">Mantequilla (225g/taza)</option>
                      <option value="agua_leche">Líquidos / Agua / Leche (240g/taza)</option>
                      <option value="cacao">Cacao en polvo (100g/taza)</option>
                    </select>
                  </div>
                </div>

                <div className="p-3 bg-dc-ok-bg/40 border border-[#E1E4D8] rounded-xl flex items-center justify-between">
                  <span className="text-xs font-medium text-dc-ok-text">
                    Peso equivalente en balanza:
                  </span>
                  <span className="text-base font-black text-dc-ok-icon font-mono">
                    {convertedGrams} gramos
                  </span>
                </div>
              </div>

              {/* Rendimiento Real & Merma de Cocción */}
              <div className="bg-dc-card p-4 rounded-2xl border border-dc-border shadow-xs space-y-3">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-dc-danger-text" />
                  <h3 className="text-xs sm:text-sm font-bold text-dc-ink">
                    Rendimiento Real &amp; Merma de Cocción
                  </h3>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="text-[10px] text-dc-ink-muted uppercase font-bold block mb-1">
                      Masa cruda (g)
                    </label>
                    <input
                      type="number"
                      step={50}
                      value={rawDoughGrams}
                      onChange={(e) => setRawDoughGrams(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 bg-dc-card border border-dc-border rounded-xl font-mono font-bold text-dc-ink outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-dc-ink-muted uppercase font-bold block mb-1">
                      Merma horno (%)
                    </label>
                    <input
                      type="number"
                      step={1}
                      value={bakeLossPercent}
                      onChange={(e) => setBakeLossPercent(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 bg-dc-card border border-dc-border rounded-xl font-mono font-bold text-dc-danger-text outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-dc-ink-muted uppercase font-bold block mb-1">
                      Porción final (g)
                    </label>
                    <input
                      type="number"
                      step={5}
                      value={portionWeightGrams}
                      onChange={(e) => setPortionWeightGrams(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 bg-dc-card border border-dc-border rounded-xl font-mono font-bold text-dc-ink outline-hidden"
                    />
                  </div>
                </div>

                <div className="p-3 bg-dc-card border border-dc-border rounded-xl grid grid-cols-2 gap-2 text-center text-xs">
                  <div>
                    <span className="text-[10px] text-dc-ink-muted uppercase block">
                      Peso Cocido Resultante
                    </span>
                    <span className="text-base font-black text-dc-ink font-mono">
                      {bakingYield.bakedWeightGrams} g
                    </span>
                    <span className="text-[10px] text-dc-danger-text block">
                      (-{bakingYield.wasteGrams} g evaporación)
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-dc-ink-muted uppercase block">
                      Porciones Reales
                    </span>
                    <span className="text-xl font-black text-dc-accent font-mono">
                      {bakingYield.realPortions} unidades
                    </span>
                    <span className="text-[10px] text-dc-ok-icon font-semibold block">
                      de {bakingYield.portionWeightGrams} g c/u
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Bottom Actions */}
        <div className="p-3.5 bg-dc-card border-t border-dc-border flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-dc-input hover:bg-dc-input text-dc-ink text-xs font-bold transition-all cursor-pointer"
          >
            Cerrar
          </button>

          {activeTab === 'factor' && onStartBatchWithScaled && selectedProduct && (
            <button
              type="button"
              onClick={() => {
                onStartBatchWithScaled(selectedProduct, targetYield);
                onClose();
              }}
              className="px-4 py-2 rounded-xl bg-dc-brand hover:bg-dc-brand-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
            >
              <ChefHat className="w-4 h-4" />
              <span>Hornear Lote con este Factor ({factor}x)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
