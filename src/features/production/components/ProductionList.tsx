import React, { useRef, useState } from 'react';
import { format } from 'date-fns';
import {
  ChefHat,
  Plus,
  Calendar,
  X,
  ArrowRight
} from 'lucide-react';
import { BusinessProfile, Product, ProductionBatch } from '../../../entities';
import {
  formatCurrency,
  CostCalculator
} from '../../../shared/lib';
import { ConfirmDialog, useModalA11y } from '../../../shared/ui';

interface ProductionListProps {
  batches: ProductionBatch[];
  products: Product[];
  business: BusinessProfile;
  onSaveBatch: (batch: ProductionBatch) => boolean | void | Promise<boolean | void>;
  onDeleteBatch: (id: string) => void;
  onOpenSaleModalForProduct?: (product: Product, batch?: ProductionBatch) => void;
  preselectedProduct?: Product | null;
  isOpenModal?: boolean;
  onCloseModal?: () => void;
  onOpenNewModal: () => void;
}

interface ProductionBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  batchesCount: number;
  business: BusinessProfile;
  preselectedProduct?: Product | null;
  initialTargetYield?: number | null;
  onSaveBatch: (batch: ProductionBatch) => boolean | void | Promise<boolean | void>;
}

export const ProductionBatchModal: React.FC<ProductionBatchModalProps> = ({
  isOpen,
  onClose,
  products,
  batchesCount,
  business,
  preselectedProduct,
  initialTargetYield,
  onSaveBatch,
}) => {
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [date, setDate] = useState<string>(() => format(new Date(), 'yyyy-MM-dd'));
  const [numberOfBatches, setNumberOfBatches] = useState<number>(1);
  const [unitsPerBatch, setUnitsPerBatch] = useState<number>(5);
  const [totalSuppliesCost, setTotalSuppliesCost] = useState<number>(25);
  const [notes, setNotes] = useState<string>('');

  useModalA11y(isOpen, onClose);

  React.useEffect(() => {
    if (!isOpen) return;
    if (preselectedProduct) {
      const batchCost = CostCalculator.calculateBatchCost(
        preselectedProduct.ingredients,
        preselectedProduct.otherDirectCosts
      );
      const baseYield = preselectedProduct.batchYieldUnits || 1;
      const hasScaledTarget = typeof initialTargetYield === 'number' && initialTargetYield > 0;
      const factor = hasScaledTarget
        ? Math.max(0.1, Math.round((initialTargetYield / baseYield) * 100) / 100)
        : 1;

      setSelectedProductId(preselectedProduct.id);
      setUnitsPerBatch(baseYield);
      setNumberOfBatches(factor);
      setTotalSuppliesCost(Math.round((batchCost || 25) * factor * 100) / 100);
      setNotes(
        hasScaledTarget
          ? `Lote escalado (${factor}x) para ${initialTargetYield} ${preselectedProduct.yieldUnitName || 'unidades'} de ${preselectedProduct.name}.`
          : `Elaboración de 1 lote de ${preselectedProduct.name}.`
      );
    } else if (!selectedProductId) {
      const first = products[0];
      if (first) {
        const batchCost = CostCalculator.calculateBatchCost(
          first.ingredients,
          first.otherDirectCosts
        );
        setSelectedProductId(first.id);
        setUnitsPerBatch(first.batchYieldUnits || 5);
        setNumberOfBatches(1);
        setTotalSuppliesCost(Math.round((batchCost || 25) * 100) / 100);
        setNotes(`Elaboración de lote para ${first.name}.`);
      }
    }
  }, [preselectedProduct, initialTargetYield, isOpen, products]);

  if (!isOpen) return null;

  const handleProductSelect = (prodId: string) => {
    setSelectedProductId(prodId);
    const prod = products.find((p) => p.id === prodId);
    if (prod) {
      const batchCost = CostCalculator.calculateBatchCost(
        prod.ingredients,
        prod.otherDirectCosts
      );
      setUnitsPerBatch(prod.batchYieldUnits);
      setTotalSuppliesCost(Math.round(batchCost * numberOfBatches * 100) / 100);
      setNotes(`Elaboración de ${numberOfBatches} lote(s) de ${prod.name}.`);
    }
  };

  const handleBatchCountChange = (count: number) => {
    setNumberOfBatches(count);
    const prod = products.find((p) => p.id === selectedProductId);
    if (prod) {
      const batchCost = CostCalculator.calculateBatchCost(
        prod.ingredients,
        prod.otherDirectCosts
      );
      setTotalSuppliesCost(Math.round(batchCost * count * 100) / 100);
    }
  };

  const safeBatches = numberOfBatches > 0 ? numberOfBatches : 1;
  const safeUnitsPerBatch = unitsPerBatch > 0 ? unitsPerBatch : 1;
  const totalUnitsProduced = Math.max(1, Math.round(safeBatches * safeUnitsPerBatch));

  const currentProduct = products.find((p) => p.id === selectedProductId);
  const sellingPrice = currentProduct ? currentProduct.sellingPrice : 0;
  const {
    costPerUnit,
    profitPerUnit,
    totalBatchRevenue: totalPotentialRevenue,
    totalBatchProfit: totalPotentialProfit,
  } = CostCalculator.calculateProductMetrics({
    ingredients: [],
    otherDirectCosts: totalSuppliesCost,
    batchYieldUnits: totalUnitsProduced,
    sellingPrice,
    suggestedMarginPercent: currentProduct?.suggestedMarginPercent || 50,
  });

  // Mismo id en los reintentos: el servidor lo usa como clave de idempotencia.
  const batchIdRef = useRef(`batch-${Date.now()}`);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId || totalUnitsProduced <= 0 || isSaving) return;

    const prod = products.find((p) => p.id === selectedProductId);
    const newBatch: ProductionBatch = {
      id: batchIdRef.current,
      batchCode: `LOTE-${new Date().getFullYear()}-${String(batchesCount + 1).padStart(3, '0')}`,
      date,
      productId: selectedProductId,
      productName: prod ? prod.name : 'Producto',
      numberOfBatches: Number(safeBatches),
      unitsPerBatch: Number(safeUnitsPerBatch),
      totalUnitsProduced: Number(totalUnitsProduced),
      totalSuppliesCost: Number(totalSuppliesCost),
      costPerUnit: Number(costPerUnit),
      unitsSold: 0,
      notes: notes.trim(),
      status: 'completado',
    };

    setIsSaving(true);
    const ok = await onSaveBatch(newBatch);
    setIsSaving(false);
    if (ok === false) return; // se queda abierto para reintentar
    batchIdRef.current = `batch-${Date.now()}`;
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-dc-card rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-dc-border space-y-4 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-dc-border">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-dc-input text-dc-accent flex items-center justify-center border border-dc-border">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-dc-ink font-serif">
                Elaborar Nuevo Lote de Producción
              </h3>
              <p className="text-xs text-dc-ink-muted">
                Descuenta insumos del inventario y calcula el costo real por unidad
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="text-dc-ink-muted hover:text-dc-accent hover:bg-dc-input p-1.5 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-dc-ink mb-1">Producto a Elaborar *</label>
            <select
              required
              value={selectedProductId}
              onChange={(e) => handleProductSelect(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-dc-border bg-dc-card font-medium text-dc-ink focus:outline-none focus:ring-2 focus:ring-dc-brand/20 focus:border-dc-danger-border"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Rendimiento base: {p.batchYieldUnits} {p.yieldUnitName})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-dc-ink mb-1">Fecha de Horneada *</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-dc-border bg-dc-card font-medium text-dc-ink focus:outline-none focus:ring-2 focus:ring-dc-brand/20 focus:border-dc-danger-border"
              />
            </div>

            <div>
              <label className="block font-bold text-dc-ink mb-1">
                Factor / Lotes Horneados *
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                required
                value={numberOfBatches}
                onChange={(e) => handleBatchCountChange(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-dc-border bg-dc-card font-mono font-bold text-dc-ink focus:outline-none focus:ring-2 focus:ring-dc-brand/20 focus:border-dc-danger-border"
              />
              <span className="text-[10px] text-dc-ink-muted mt-0.5 block">Ej: 1 lote o 2.5x escalado</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-dc-ink mb-1">
                Unidades Base por Receta *
              </label>
              <input
                type="number"
                min="1"
                required
                value={unitsPerBatch}
                onChange={(e) => setUnitsPerBatch(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-dc-border bg-dc-card font-mono font-bold text-dc-ink focus:outline-none focus:ring-2 focus:ring-dc-brand/20 focus:border-dc-danger-border"
              />
              <span className="text-[10px] text-dc-ink-muted mt-0.5 block">Rendimiento original de la fórmula</span>
            </div>

            <div>
              <label className="block font-bold text-dc-ink mb-1">
                Gasto Total en Insumos ({business.currencySymbol}) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={totalSuppliesCost}
                onChange={(e) => setTotalSuppliesCost(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-dc-border bg-dc-card font-mono font-bold text-dc-ink focus:outline-none focus:ring-2 focus:ring-dc-brand/20 focus:border-dc-danger-border"
              />
              <span className="text-[10px] text-dc-ink-muted mt-0.5 block">Total invertido en materias primas</span>
            </div>
          </div>

          <div className="bg-dc-card p-4 rounded-2xl border border-dc-border space-y-3 shadow-2xs">
            <span className="text-[10px] font-bold text-dc-ink-muted uppercase tracking-wider block">
              Desglose de Costo y Utilidad del Lote:
            </span>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-dc-card p-2.5 rounded-xl border border-dc-border">
                <span className="text-[9px] text-dc-ink-muted uppercase font-semibold">Total Unidades</span>
                <div className="text-sm font-bold text-dc-ink font-mono mt-0.5">
                  {totalUnitsProduced} u
                </div>
              </div>

              <div className="bg-dc-card p-2.5 rounded-xl border border-dc-border">
                <span className="text-[9px] text-dc-ink-muted uppercase font-semibold">Costo por Unidad</span>
                <div className="text-sm font-bold text-dc-accent font-mono mt-0.5">
                  {formatCurrency(costPerUnit, business.currencySymbol)}
                </div>
              </div>

              <div className="bg-dc-ok-bg/30 p-2.5 rounded-xl border border-[#E1E4D8]">
                <span className="text-[9px] text-dc-ok-text uppercase font-semibold">Ganancia / Unidad</span>
                <div className="text-sm font-bold text-dc-ok-icon font-mono mt-0.5">
                  +{formatCurrency(profitPerUnit, business.currencySymbol)}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-dc-ink-muted leading-relaxed">
              Al vender las <strong className="text-dc-ink">{totalUnitsProduced} unidades</strong> a{' '}
              <strong className="text-dc-ink">{formatCurrency(sellingPrice, business.currencySymbol)} c/u</strong>, ingresarás{' '}
              <strong className="text-dc-ink">{formatCurrency(totalPotentialRevenue, business.currencySymbol)}</strong>, recuperas{' '}
              <strong className="text-dc-ink">{formatCurrency(totalSuppliesCost, business.currencySymbol)}</strong> de insumos y obtienes{' '}
              <strong className="text-dc-ok-icon">+{formatCurrency(totalPotentialProfit, business.currencySymbol)} de utilidad neta</strong>.
            </p>
          </div>

          <div>
            <label className="block font-bold text-dc-ink mb-1">Notas / Observaciones del Lote</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej: Salieron perfectas, horneadas a 170°C"
              className="w-full px-3.5 py-2 rounded-xl border border-dc-border bg-dc-card text-dc-ink focus:outline-none focus:ring-2 focus:ring-dc-brand/20 focus:border-dc-danger-border"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-dc-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-dc-border bg-dc-card text-dc-ink hover:bg-dc-input/70 font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-dc-brand hover:bg-dc-brand-hover text-white font-bold shadow-sm cursor-pointer transition-all active:scale-95"
            >
              Registrar Lote
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ProductionList: React.FC<ProductionListProps> = ({
  batches,
  products,
  business,
  onSaveBatch,
  onDeleteBatch,
  onOpenSaleModalForProduct,
  preselectedProduct,
  isOpenModal = false,
  onCloseModal,
  onOpenNewModal,
}) => {
  const [batchToDelete, setBatchToDelete] = useState<ProductionBatch | null>(null);

  const activeBatchesCount = batches.filter(
    (b) => (b.totalUnitsProduced || 0) > (b.unitsSold || 0)
  ).length;
  const totalProduced = batches.reduce((acc, b) => acc + (b.totalUnitsProduced || 0), 0);
  const totalAvailable = batches.reduce(
    (acc, b) => acc + Math.max(0, (b.totalUnitsProduced || 0) - (b.unitsSold || 0)),
    0
  );
  const totalProductionCost =
    Math.round(batches.reduce((acc, b) => acc + (b.totalSuppliesCost || 0), 0) * 100) / 100;

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-dc-card p-5 rounded-2xl border border-dc-border shadow-xs">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-dc-ink font-serif">
            Producción y Lotes Horneados
          </h2>
          <p className="text-xs text-dc-ink-muted mt-0.5">
            Controla los lotes elaborados, las unidades disponibles en vitrina y el costo real de cada tanda.
          </p>
        </div>

        <button
          onClick={onOpenNewModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-dc-brand hover:bg-dc-brand-hover text-white font-bold text-xs sm:text-sm shadow-sm transition-all duration-150 active:scale-95 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-dc-accent" />
          <span>+ Nuevo lote</span>
        </button>
      </div>

      {/* Operational KPI Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-dc-card p-4 rounded-2xl border border-dc-border shadow-xs">
          <span className="text-[11px] font-bold text-dc-ink-muted uppercase tracking-wider block">
            Lotes Activos
          </span>
          <span className="text-xl font-bold font-mono text-dc-ink mt-1 block">
            {activeBatchesCount} de {batches.length}
          </span>
        </div>

        <div className="bg-dc-card p-4 rounded-2xl border border-dc-border shadow-xs">
          <span className="text-[11px] font-bold text-dc-ink-muted uppercase tracking-wider block">
            Unidades Producidas
          </span>
          <span className="text-xl font-bold font-mono text-dc-ink mt-1 block">
            {totalProduced} u
          </span>
        </div>

        <div className="bg-dc-card p-4 rounded-2xl border border-[#E1E4D8] shadow-xs">
          <span className="text-[11px] font-bold text-dc-ok-icon uppercase tracking-wider block">
            Unidades Disponibles
          </span>
          <span className="text-xl font-bold font-mono text-dc-ok-icon mt-1 block">
            {totalAvailable} u
          </span>
        </div>

        <div className="bg-dc-card p-4 rounded-2xl border border-dc-border shadow-xs">
          <span className="text-[11px] font-bold text-dc-ink-muted uppercase tracking-wider block">
            Costo de Producción
          </span>
          <span className="text-xl font-bold font-mono text-dc-accent mt-1 block">
            {formatCurrency(totalProductionCost, business.currencySymbol)}
          </span>
        </div>
      </div>

      {/* Batches Table */}
      <div className="bg-dc-card rounded-2xl border border-dc-border shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-dc-elevated border-b border-dc-border text-dc-ink-muted font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3.5 px-4">Lote / Fecha</th>
                <th className="py-3.5 px-4">Producto Elaborado</th>
                <th className="py-3.5 px-4 text-center">Producción</th>
                <th className="py-3.5 px-4 text-right">Gasto Insumos</th>
                <th className="py-3.5 px-4 text-right">Costo / U</th>
                <th className="py-3.5 px-4 text-center">Ventas / Stock</th>
                <th className="py-3.5 px-4 text-right">Estado</th>
                <th className="py-3.5 px-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8D2B5]/60">
              {batches.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-dc-ink-muted">
                    No se han registrado lotes de producción aún.
                  </td>
                </tr>
              ) : (
                batches.map((batch) => {
                  const remaining = batch.totalUnitsProduced - batch.unitsSold;
                  const isExhausted = remaining <= 0;
                  const prod = products.find((p) => p.id === batch.productId);

                  return (
                    <tr key={batch.id} className="hover:bg-dc-elevated/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-dc-ink">{batch.batchCode}</div>
                        <div className="text-[11px] text-dc-ink-muted flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-dc-accent" />
                          <span>{batch.date}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-dc-ink">{batch.productName}</div>
                        {batch.notes && (
                          <div className="text-[10px] text-dc-ink-muted line-clamp-1 mt-0.5">{batch.notes}</div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="font-bold text-dc-ink font-mono">
                          {batch.totalUnitsProduced} unidades
                        </div>
                        <span className="text-[10px] text-dc-ink-muted">
                          ({batch.numberOfBatches} lotes &times; {batch.unitsPerBatch} u)
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-bold text-dc-ink">
                        {formatCurrency(batch.totalSuppliesCost, business.currencySymbol)}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <span className="font-mono font-bold text-dc-accent bg-dc-elevated px-2 py-0.5 rounded-lg border border-dc-border">
                          {formatCurrency(batch.costPerUnit, business.currencySymbol)} / u
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="text-dc-ink font-medium font-mono">
                          {batch.unitsSold} / {batch.totalUnitsProduced}
                        </div>
                        <span className="text-[10px] text-dc-ok-icon font-bold">
                          {remaining > 0 ? `${remaining} en taller` : 'Agotado'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isExhausted
                              ? 'bg-stone-100 text-stone-500'
                              : 'bg-dc-ok-bg/60 text-dc-ok-text border border-[#E1E4D8]'
                          }`}
                        >
                          {isExhausted ? 'Agotado' : 'Disponible'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {prod && remaining > 0 && onOpenSaleModalForProduct && (
                            <button
                              onClick={() => onOpenSaleModalForProduct(prod, batch)}
                              className="px-2.5 py-1 rounded-xl bg-dc-input/80 hover:bg-dc-input text-dc-accent font-bold text-[11px] flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                              title="Registrar venta de este lote"
                            >
                              <span>Vender</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setBatchToDelete(batch)}
                            title="Eliminar lote"
                            className="p-1.5 text-dc-ink-subtle hover:text-dc-danger-text hover:bg-dc-danger-bg/70 rounded-lg transition-all active:scale-95 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isOpenModal && onCloseModal && (
        <ProductionBatchModal
          isOpen={isOpenModal}
          onClose={onCloseModal}
          products={products}
          batchesCount={batches.length}
          business={business}
          preselectedProduct={preselectedProduct}
          onSaveBatch={onSaveBatch}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(batchToDelete)}
        title="Eliminar lote de producción"
        description={`¿Deseas eliminar el registro del ${batchToDelete?.batchCode || ''}? Se restaurarán en el inventario los insumos consumidos por este lote.`}
        confirmLabel="Sí, eliminar y restaurar insumos"
        variant="danger"
        onConfirm={() => {
          if (batchToDelete) {
            onDeleteBatch(batchToDelete.id);
          }
        }}
        onCancel={() => setBatchToDelete(null)}
      />
    </div>
  );
};
