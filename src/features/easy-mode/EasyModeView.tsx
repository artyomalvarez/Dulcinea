import React, { useMemo, useRef, useState } from 'react';
import { format, isSameDay, parseISO, isValid } from 'date-fns';
import {
  ShoppingBag,
  ChefHat,
  AlertTriangle,
  TrendingUp,
  Volume2,
  ArrowLeft,
  Plus,
  Minus,
  Check,
  MessageCircle,
  Lock,
} from 'lucide-react';
import { toast } from 'sonner';
import type {
  BusinessProfile,
  Ingredient,
  Product,
  ProductionBatch,
  Sale,
  SaleItem,
  WasteRecord,
} from '../../entities';
import {
  CostCalculator,
  SalesService,
  StockService,
  buildSupplierWhatsAppUrl,
  formatCurrency,
} from '../../shared/lib';
import { PRODUCT_FALLBACK_SVG } from '../../shared/ui';
import { speakInSpanish } from './easyModePrefs';

type EasyFlow = 'home' | 'sell' | 'bake' | 'shortage' | 'summary' | 'done';

interface EasyModeViewProps {
  business: BusinessProfile;
  products: Product[];
  ingredients: Ingredient[];
  batches: ProductionBatch[];
  sales: Sale[];
  hasPin: boolean;
  onSaveSale: (sale: Sale) => Promise<boolean> | boolean;
  onSaveBatch: (batch: ProductionBatch) => Promise<boolean> | boolean;
  onSaveWaste: (waste: WasteRecord) => Promise<boolean> | boolean;
  onConfigurePin: () => void;
  onExitEasyMode: () => void;
}

export const EasyModeView: React.FC<EasyModeViewProps> = ({
  business,
  products,
  ingredients,
  batches,
  sales,
  hasPin,
  onSaveSale,
  onSaveBatch,
  onSaveWaste,
  onConfigurePin,
  onExitEasyMode,
}) => {
  const [flow, setFlow] = useState<EasyFlow>('home');
  const [doneMessage, setDoneMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Flujo 1: Vendí algo
  const [sellProduct, setSellProduct] = useState<Product | null>(null);
  const [sellQty, setSellQty] = useState(1);
  const [sellPayment, setSellPayment] = useState<'Efectivo' | 'Transferencia' | 'Tarjeta'>('Efectivo');
  const saleIdRef = useRef(`easy-sale-${Date.now()}`);

  // Flujo 2: Horneé
  const [bakeProduct, setBakeProduct] = useState<Product | null>(null);
  const [bakeTandas, setBakeTandas] = useState(1);
  const batchIdRef = useRef(`easy-batch-${Date.now()}`);

  // Flujo 3: Se acabó / perdió algo
  const [lossIngredient, setLossIngredient] = useState<Ingredient | null>(null);
  const [lossQty, setLossQty] = useState(1);

  const { items: shoppingListItems, totalEstimatedRestockCost } = useMemo(
    () => StockService.buildShoppingList(ingredients),
    [ingredients]
  );

  const todaySummary = useMemo(() => {
    const today = new Date();
    const todaySales = sales.filter((s) => {
      const d = parseISO(s.date);
      return isValid(d) && isSameDay(d, today);
    });
    const soldMoney = todaySales.reduce((acc, s) => acc + s.totalAmount, 0);
    const unitsLeft = batches.reduce(
      (acc, b) => acc + Math.max(0, (b.totalUnitsProduced || 0) - (b.unitsSold || 0)),
      0
    );
    return { soldMoney, salesCount: todaySales.length, unitsLeft };
  }, [sales, batches]);

  const handleReadAloud = (text: string) => {
    if (!speakInSpanish(text)) {
      toast.info('Este navegador no tiene lectura por voz disponible.');
    }
  };

  const resetToHome = () => {
    setSellProduct(null);
    setSellQty(1);
    setBakeProduct(null);
    setBakeTandas(1);
    setLossIngredient(null);
    setLossQty(1);
    setFlow('home');
  };

  const confirmSale = async () => {
    if (!sellProduct || isSaving) return;
    const metrics = CostCalculator.calculateProductMetrics(sellProduct);
    const itemTotals = SalesService.calculateSaleItemTotals({
      quantity: sellQty,
      unitCost: metrics.costPerUnit,
      unitPrice: sellProduct.sellingPrice,
    });
    const item: SaleItem = {
      productId: sellProduct.id,
      productName: sellProduct.name,
      quantity: sellQty,
      unitCost: metrics.costPerUnit,
      unitPrice: sellProduct.sellingPrice,
      totalPrice: itemTotals.totalPrice,
      unitProfit: itemTotals.unitProfit,
    };
    const { subtotal, totalCost, netProfit, taxAmount, totalAmount } =
      SalesService.calculateSaleTotals([item], business.defaultTaxRate || 0);

    const newSale: Sale = {
      id: saleIdRef.current,
      saleNumber: `VTA-${String(sales.length + 1).padStart(3, '0')}`,
      date: format(new Date(), 'yyyy-MM-dd'),
      customerName: 'Cliente Mostrador',
      customerPhone: '',
      customerEmail: '',
      items: [item],
      subtotal,
      taxRatePercent: business.defaultTaxRate || 0,
      taxAmount,
      totalAmount,
      totalCost,
      netProfit,
      paymentMethod: sellPayment,
      paymentStatus: 'Pagado',
      notes: 'Registrada desde Modo Fácil',
    };

    setIsSaving(true);
    const ok = await onSaveSale(newSale);
    setIsSaving(false);
    if (ok === false) return;
    saleIdRef.current = `easy-sale-${Date.now()}`;
    setDoneMessage(`¡Listo! Anotamos ${sellQty} de ${sellProduct.name}.`);
    setFlow('done');
  };

  const confirmBake = async () => {
    if (!bakeProduct || isSaving) return;
    const metrics = CostCalculator.calculateProductMetrics(bakeProduct);
    const newBatch: ProductionBatch = {
      id: batchIdRef.current,
      batchCode: `TANDA-${new Date().getFullYear()}-${String(batches.length + 1).padStart(3, '0')}`,
      date: format(new Date(), 'yyyy-MM-dd'),
      productId: bakeProduct.id,
      productName: bakeProduct.name,
      numberOfBatches: bakeTandas,
      unitsPerBatch: bakeProduct.batchYieldUnits,
      totalUnitsProduced: bakeProduct.batchYieldUnits * bakeTandas,
      unitsSold: 0,
      totalSuppliesCost: Math.round(metrics.totalBatchCost * bakeTandas * 100) / 100,
      costPerUnit: metrics.costPerUnit,
      notes: 'Registrada desde Modo Fácil',
      status: 'completado',
    };

    setIsSaving(true);
    const ok = await onSaveBatch(newBatch);
    setIsSaving(false);
    if (ok === false) return;
    batchIdRef.current = `easy-batch-${Date.now()}`;
    setDoneMessage(
      `¡Horneada guardada! Salieron ${newBatch.totalUnitsProduced} de ${bakeProduct.name}.`
    );
    setFlow('done');
  };

  const confirmLoss = async () => {
    if (!lossIngredient || isSaving) return;
    const costLost = Math.round(
      ((lossIngredient.purchaseCost || 0) /
        Math.max(1, lossIngredient.purchasePackageQuantity || 1)) *
        lossQty *
        100
    ) / 100;

    const waste: WasteRecord = {
      id: `easy-waste-${Date.now()}`,
      date: format(new Date(), 'yyyy-MM-dd'),
      type: 'insumo_vencido',
      itemId: lossIngredient.id,
      itemName: lossIngredient.name,
      quantity: lossQty,
      unit: lossIngredient.purchasePackageUnit,
      directCostLost: costLost,
      potentialRevenueLost: 0,
      reason: 'caducado',
      notes: 'Reportado desde Modo Fácil',
    };

    setIsSaving(true);
    const ok = await onSaveWaste(waste);
    setIsSaving(false);
    if (ok === false) return;
    setDoneMessage(`Anotamos que faltan o se perdieron ${lossQty} ${lossIngredient.purchasePackageUnit} de ${lossIngredient.name}.`);
    setFlow('done');
  };

  if (flow === 'done') {
    return (
      <div className="max-w-xl mx-auto py-8 px-4 text-center space-y-6">
        <div className="w-24 h-24 rounded-full bg-dc-ok-bg text-dc-ok-icon mx-auto flex items-center justify-center shadow-lg">
          <Check className="w-12 h-12" strokeWidth={3} />
        </div>
        <h1 className="text-3xl font-extrabold text-dc-ink">{doneMessage}</h1>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => handleReadAloud(doneMessage)}
            className="min-h-[56px] px-6 rounded-2xl border border-dc-border bg-dc-card text-dc-ink font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Volume2 className="w-5 h-5 text-dc-accent" />
            <span>Léemelo</span>
          </button>
          <button
            type="button"
            onClick={resetToHome}
            className="min-h-[56px] px-8 rounded-2xl bg-dc-brand hover:bg-dc-brand-hover text-white font-bold text-lg cursor-pointer shadow-md"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-4 px-2 sm:px-4 space-y-6">
      {/* Barra superior del Modo Fácil */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {flow !== 'home' ? (
          <button
            type="button"
            onClick={resetToHome}
            className="min-h-[48px] px-4 rounded-2xl bg-dc-card border border-dc-border text-dc-ink font-bold text-base inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Atrás</span>
          </button>
        ) : (
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-dc-ink font-serif">
              ¿Qué hiciste ahora?
            </h1>
            <p className="text-base text-dc-ink-muted">Toca un botón grande para empezar.</p>
          </div>
        )}

        <button
          type="button"
          onClick={() =>
            handleReadAloud(
              flow === 'home'
                ? 'Modo Fácil. Toca Vendí algo para cobrar, Horneé para anotar una tanda, Se acabó algo si falta un ingrediente, o Cómo voy hoy para escuchar tus ventas.'
                : flow === 'summary'
                ? `Hoy llevas ${todaySummary.salesCount} ventas por ${Math.round(todaySummary.soldMoney)} pesos, quedan ${todaySummary.unitsLeft} productos en vitrina y ${shoppingListItems.length} ingredientes por comprar.`
                : 'Elige una foto y ajusta la cantidad con los botones más y menos.'
            )
          }
          className="min-h-[48px] px-4 rounded-2xl bg-dc-elevated border border-dc-border text-dc-accent font-bold text-base inline-flex items-center gap-2 cursor-pointer"
        >
          <Volume2 className="w-5 h-5" />
          <span>Léemelo</span>
        </button>
      </div>

      {/* HOME: 4 BOTONES ENORMES */}
      {flow === 'home' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setFlow('sell')}
              className="min-h-[156px] p-6 rounded-3xl bg-[#590907] hover:bg-[#470705] text-white shadow-lg flex flex-col justify-between text-left cursor-pointer active:scale-[0.98] transition-transform"
            >
              <ShoppingBag className="w-11 h-11 text-[#E8D2B5]" />
              <div>
                <span className="text-2xl font-extrabold block">Vendí algo</span>
                <span className="text-sm text-[#E8D2B5]">Toca la foto y cobra rápido</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFlow('bake')}
              className="min-h-[156px] p-6 rounded-3xl bg-[#E8D2B5] hover:bg-[#dfc29c] text-[#4A1210] shadow-lg flex flex-col justify-between text-left cursor-pointer active:scale-[0.98] transition-transform"
            >
              <ChefHat className="w-11 h-11" />
              <div>
                <span className="text-2xl font-extrabold block">Horneé</span>
                <span className="text-sm opacity-85">Anota cuántas tandas salieron</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFlow('shortage')}
              className="min-h-[156px] p-6 rounded-3xl bg-[#3F4534] hover:bg-[#323729] text-white shadow-lg flex flex-col justify-between text-left cursor-pointer active:scale-[0.98] transition-transform"
            >
              <AlertTriangle className="w-11 h-11 text-[#E8D2B5]" />
              <div>
                <span className="text-2xl font-extrabold block">Se acabó algo</span>
                <span className="text-sm text-[#D4D5CC]">Avisar o pedir por WhatsApp</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFlow('summary')}
              className="min-h-[156px] p-6 rounded-3xl bg-[#8F4327] hover:bg-[#77361e] text-white shadow-lg flex flex-col justify-between text-left cursor-pointer active:scale-[0.98] transition-transform"
            >
              <TrendingUp className="w-11 h-11 text-[#FAF5EE]" />
              <div>
                <span className="text-2xl font-extrabold block">¿Cómo voy hoy?</span>
                <span className="text-sm text-[#FAF5EE]/90">Cuánto vendí y qué queda</span>
              </div>
            </button>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-dc-border">
            <button
              type="button"
              onClick={onConfigurePin}
              className="min-h-[48px] px-4 rounded-2xl border border-dc-border bg-dc-card text-dc-ink font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4 text-dc-accent" />
              <span>{hasPin ? 'Cambiar PIN de dueña' : 'Proteger con PIN de dueña'}</span>
            </button>

            <button
              type="button"
              onClick={onExitEasyMode}
              className="min-h-[48px] px-4 rounded-2xl text-dc-accent font-bold text-sm underline underline-offset-4 cursor-pointer"
            >
              Ir al Modo Completo (Finanzas y Facturas)
            </button>
          </div>
        </>
      )}

      {/* FLUJO 1: VENDÍ ALGO (<= 3 TOQUES) */}
      {flow === 'sell' && (
        <div className="space-y-5">
          <h2 className="text-2xl font-extrabold text-dc-ink">
            {sellProduct ? `¿Cuántos de "${sellProduct.name}"?` : '1. Toca lo que vendiste'}
          </h2>

          {!sellProduct ? (
            products.length === 0 ? (
              <p className="p-6 rounded-3xl bg-dc-card border border-dc-border text-base text-dc-ink-muted">
                Aún no tienes recetas creadas. Pide a la dueña agregar la primera en Modo Completo.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {products.map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => {
                      setSellProduct(prod);
                      setSellQty(1);
                    }}
                    className="p-3 rounded-3xl bg-dc-card border-2 border-dc-border hover:border-dc-brand text-left space-y-2 cursor-pointer active:scale-95 transition-transform"
                  >
                    <img
                      src={prod.imageUrl || PRODUCT_FALLBACK_SVG}
                      alt={prod.name}
                      className="w-full h-28 rounded-2xl object-cover bg-dc-elevated"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = PRODUCT_FALLBACK_SVG;
                      }}
                    />
                    <div className="font-bold text-base text-dc-ink leading-tight line-clamp-2">
                      {prod.name}
                    </div>
                    <div className="font-mono font-bold text-base text-dc-accent">
                      {formatCurrency(prod.sellingPrice, business.currencySymbol)}
                    </div>
                  </button>
                ))}
              </div>
            )
          ) : (
            <div className="bg-dc-card rounded-3xl border border-dc-border p-6 space-y-6">
              <div className="flex items-center justify-center gap-6">
                <button
                  type="button"
                  onClick={() => setSellQty((q) => Math.max(1, q - 1))}
                  aria-label="Restar uno"
                  className="w-16 h-16 rounded-2xl bg-dc-elevated border border-dc-border flex items-center justify-center text-dc-ink cursor-pointer active:scale-90"
                >
                  <Minus className="w-8 h-8" />
                </button>
                <span className="text-5xl font-extrabold font-mono text-dc-ink min-w-[72px] text-center">
                  {sellQty}
                </span>
                <button
                  type="button"
                  onClick={() => setSellQty((q) => q + 1)}
                  aria-label="Sumar uno"
                  className="w-16 h-16 rounded-2xl bg-dc-brand text-white flex items-center justify-center cursor-pointer active:scale-90"
                >
                  <Plus className="w-8 h-8" />
                </button>
              </div>

              <div className="text-center text-2xl font-extrabold font-mono text-dc-accent">
                Total: {formatCurrency(sellProduct.sellingPrice * sellQty, business.currencySymbol)}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['Efectivo', 'Transferencia', 'Tarjeta'] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setSellPayment(method)}
                    className={`min-h-[52px] rounded-2xl font-bold text-sm border cursor-pointer ${
                      sellPayment === method
                        ? 'bg-dc-brand text-white border-dc-brand'
                        : 'bg-dc-elevated text-dc-ink border-dc-border'
                    }`}
                  >
                    {method === 'Transferencia' ? 'Nequi / Transf.' : method}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => void confirmSale()}
                className="w-full min-h-[64px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xl inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Check className="w-7 h-7" />
                <span>{isSaving ? 'Guardando...' : 'Confirmar venta'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* FLUJO 2: HORNEÉ */}
      {flow === 'bake' && (
        <div className="space-y-5">
          <h2 className="text-2xl font-extrabold text-dc-ink">
            {bakeProduct ? `¿Cuántas tandas de "${bakeProduct.name}"?` : '1. Toca qué horneaste'}
          </h2>

          {!bakeProduct ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {products.map((prod) => (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => {
                    setBakeProduct(prod);
                    setBakeTandas(1);
                  }}
                  className="p-3 rounded-3xl bg-dc-card border-2 border-dc-border hover:border-dc-brand text-left space-y-2 cursor-pointer active:scale-95 transition-transform"
                >
                  <img
                    src={prod.imageUrl || PRODUCT_FALLBACK_SVG}
                    alt={prod.name}
                    className="w-full h-28 rounded-2xl object-cover bg-dc-elevated"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = PRODUCT_FALLBACK_SVG;
                    }}
                  />
                  <div className="font-bold text-base text-dc-ink leading-tight">{prod.name}</div>
                  <div className="text-xs text-dc-ink-muted">
                    Salen {prod.batchYieldUnits} por tanda
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="bg-dc-card rounded-3xl border border-dc-border p-6 space-y-6">
              <div className="flex items-center justify-center gap-6">
                <button
                  type="button"
                  onClick={() => setBakeTandas((q) => Math.max(1, q - 1))}
                  className="w-16 h-16 rounded-2xl bg-dc-elevated border border-dc-border flex items-center justify-center text-dc-ink cursor-pointer"
                >
                  <Minus className="w-8 h-8" />
                </button>
                <span className="text-5xl font-extrabold font-mono text-dc-ink min-w-[72px] text-center">
                  {bakeTandas}
                </span>
                <button
                  type="button"
                  onClick={() => setBakeTandas((q) => q + 1)}
                  className="w-16 h-16 rounded-2xl bg-dc-brand text-white flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-8 h-8" />
                </button>
              </div>
              <p className="text-center text-xl font-bold text-dc-ink">
                Salen {bakeProduct.batchYieldUnits * bakeTandas} {bakeProduct.yieldUnitName || 'unidades'}
              </p>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void confirmBake()}
                className="w-full min-h-[64px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xl inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Check className="w-7 h-7" />
                <span>{isSaving ? 'Guardando...' : 'Anotar horneada'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* FLUJO 3: SE ACABÓ ALGO */}
      {flow === 'shortage' && (
        <div className="space-y-5">
          {shoppingListItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const url = buildSupplierWhatsAppUrl(
                  shoppingListItems,
                  business.businessName || 'Dulcinea',
                  business.currencySymbol,
                  totalEstimatedRestockCost
                );
                window.open(url, '_blank', 'noopener,noreferrer');
              }}
              className="w-full min-h-[60px] px-5 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-lg inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
            >
              <MessageCircle className="w-6 h-6" />
              <span>Pedir lo que falta por WhatsApp ({shoppingListItems.length})</span>
            </button>
          )}

          <h2 className="text-2xl font-extrabold text-dc-ink">
            {lossIngredient
              ? `¿Cuánto se perdió o acabó de "${lossIngredient.name}"?`
              : 'O toca un ingrediente que se perdió:'}
          </h2>

          {!lossIngredient ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ingredients.map((ing) => (
                <button
                  key={ing.id}
                  type="button"
                  onClick={() => {
                    setLossIngredient(ing);
                    setLossQty(1);
                  }}
                  className="min-h-[68px] p-4 rounded-2xl bg-dc-card border border-dc-border hover:border-dc-brand flex items-center justify-between text-left cursor-pointer"
                >
                  <span className="font-bold text-base text-dc-ink">{ing.name}</span>
                  <span className="font-mono text-sm text-dc-ink-muted">
                    Hay {ing.currentStock} {ing.purchasePackageUnit}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="bg-dc-card rounded-3xl border border-dc-border p-6 space-y-6">
              <div className="flex items-center justify-center gap-6">
                <button
                  type="button"
                  onClick={() => setLossQty((q) => Math.max(1, q - 1))}
                  className="w-16 h-16 rounded-2xl bg-dc-elevated border border-dc-border flex items-center justify-center text-dc-ink cursor-pointer"
                >
                  <Minus className="w-8 h-8" />
                </button>
                <span className="text-4xl font-extrabold font-mono text-dc-ink text-center">
                  {lossQty} {lossIngredient.purchasePackageUnit}
                </span>
                <button
                  type="button"
                  onClick={() => setLossQty((q) => q + 1)}
                  className="w-16 h-16 rounded-2xl bg-dc-brand text-white flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-8 h-8" />
                </button>
              </div>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void confirmLoss()}
                className="w-full min-h-[64px] rounded-2xl bg-dc-brand hover:bg-dc-brand-hover disabled:opacity-50 text-white font-extrabold text-xl inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Check className="w-7 h-7" />
                <span>{isSaving ? 'Guardando...' : 'Anotar pérdida'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* FLUJO 4: ¿CÓMO VOY HOY? */}
      {flow === 'summary' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-6 rounded-3xl bg-dc-card border border-dc-border space-y-1">
            <span className="text-sm font-bold text-dc-ink-muted uppercase">Vendí hoy</span>
            <div className="text-3xl font-extrabold font-mono text-dc-accent">
              {formatCurrency(todaySummary.soldMoney, business.currencySymbol)}
            </div>
            <span className="text-sm text-dc-ink-muted">{todaySummary.salesCount} ventas</span>
          </div>

          <div className="p-6 rounded-3xl bg-dc-card border border-dc-border space-y-1">
            <span className="text-sm font-bold text-dc-ink-muted uppercase">En vitrina</span>
            <div className="text-3xl font-extrabold font-mono text-dc-ok-icon">
              {todaySummary.unitsLeft} u
            </div>
            <span className="text-sm text-dc-ink-muted">Listos para vender</span>
          </div>

          <div className="p-6 rounded-3xl bg-dc-card border border-dc-border space-y-1">
            <span className="text-sm font-bold text-dc-ink-muted uppercase">Por comprar</span>
            <div className="text-3xl font-extrabold font-mono text-dc-danger-text">
              {shoppingListItems.length}
            </div>
            <span className="text-sm text-dc-ink-muted">Ingredientes bajos</span>
          </div>
        </div>
      )}
    </div>
  );
};
