import React, { useEffect, useState, useMemo, useRef } from 'react';
import { addDays, format } from 'date-fns';
import {
  X,
  Store,
  Calendar,
  User,
  Search,
  Plus,
  Minus,
  Sparkles,
  CreditCard,
  Banknote,
  Smartphone,
  Check,
  Receipt,
  Layers,
} from 'lucide-react';
import {
  BusinessProfile,
  Product,
  ProductionBatch,
  Sale,
  SaleItem,
} from '../../../entities';
import { CostCalculator, SalesService, formatCurrency, upsertTagDate } from '../../../shared/lib';
import { useModalA11y, PRODUCT_FALLBACK_SVG } from '../../../shared/ui';
import {
  clampQuantitiesToAvailable,
  computeStockShortfalls,
  formatStockShortfallMessage,
} from '../lib/stockConflict';

export interface SaleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  batches?: ProductionBatch[];
  salesCount: number;
  business: BusinessProfile;
  preselectedProduct?: Product | null;
  /** Incrementa cuando el servidor responde 409 INSUFFICIENT_STOCK para ofrecer ajustar cantidades. */
  stockConflictSeq?: number;
  /** Devuelve false si el guardado falló: el formulario se queda abierto para reintentar. */
  onSaveSale: (sale: Sale) => boolean | void | Promise<boolean | void>;
}

const PASTEL_IMGS = [
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDg8pn0cClNCNODCXoaRD3UdwtF31qB45-8ueXTH-y8wthkIR0syYtDr1534uhbMMaEjjOua1HcmOwEFMk5KtdoxNG5MU5vqhbtpzRdJ3l3TY1KHlLeLQ_xk6Sd22a104bA3cbS_7NdUVW3Fo14DdM50y-clNdeSyGEMSMgd7AxUWPPJ1oNqtj2SsQI3ugo97ru2ULd4ijjYWow_TRbC-xAcNg7DNRwPD_5_o1RgM0',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuApDpiB-Fqal8KqM2W2FBKdhE1QF4hjM7neRQU8LzbY9nVUoljA3dDp16c53xGzE15zZO52NEvpWOMz0mC_Rz5mYm0_IFOFV-4m3-7hrUmnRLTptj1LtHlIxVPpLbuF39ESWrKtXCLbV-EYJ5J9YXbyT_fWYcWdw2Vuap9bacYiZFEte6H5BJEtXzwYp-xTJ432K8MSpWl-aIkqJfIIbPiJmnA6a8x488H1gjBehCc',
  'https://images.unsplash.com/photo-1549903072-7e6e0bedb7fb?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80',
];

export const SaleFormModal: React.FC<SaleFormModalProps> = ({
  isOpen,
  onClose,
  products,
  batches = [],
  salesCount,
  business,
  preselectedProduct,
  stockConflictSeq = 0,
  onSaveSale,
}) => {
  const [orderType, setOrderType] = useState<'counter' | 'order'>('counter');
  const [deliveryDate, setDeliveryDate] = useState(() => format(addDays(new Date(), 1), 'yyyy-MM-dd'));
  const [customerName, setCustomerName] = useState('Cliente Mostrador');
  const [customerPhone, setCustomerPhone] = useState('');
  const [showCustomerEdit, setShowCustomerEdit] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('todas');
  const [paymentMethod, setPaymentMethod] = useState<'Efectivo' | 'Tarjeta' | 'Transferencia'>('Efectivo');
  const [cashTendered, setCashTendered] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dismissedConflictSeq, setDismissedConflictSeq] = useState(0);

  // Cart: Map of productId -> quantity
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!isOpen) return;
    setOrderType('counter');
    setDeliveryDate(format(addDays(new Date(), 1), 'yyyy-MM-dd'));
    setCustomerName('Cliente Mostrador');
    setCustomerPhone('');
    setShowCustomerEdit(false);
    setSearchTerm('');
    setSelectedCategory('todas');
    setPaymentMethod('Efectivo');
    setCashTendered(0);
    setIsSubmitting(false);
    setDismissedConflictSeq(0);

    if (preselectedProduct) {
      setCartQuantities({ [preselectedProduct.id]: 1 });
    } else {
      setCartQuantities({});
    }
  }, [isOpen, preselectedProduct]);

  // Categories
  const categories = useMemo(() => {
    const cats = new Set<string>();
    products.forEach((p) => {
      if (p.category) cats.add(p.category);
    });
    return ['todas', ...Array.from(cats)];
  }, [products]);

  // Filtered products for Vitrina
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = selectedCategory === 'todas' || p.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [products, searchTerm, selectedCategory]);

  // Product batch info lookup
  const getProductBatches = (productId: string) => {
    return batches
      .filter((b) => b.productId === productId && (b.totalUnitsProduced - b.unitsSold) > 0)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setDismissedConflictSeq(stockConflictSeq);
    setCartQuantities((prev) => {
      const current = prev[productId] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  };

  // Build saleItems from cartQuantities
  const saleItems: SaleItem[] = useMemo(() => {
    return Object.entries(cartQuantities)
      .map(([prodId, qty]) => {
        const prod = products.find((p) => p.id === prodId);
        if (!prod || qty <= 0) return null;

        const metrics = CostCalculator.calculateProductMetrics(prod);
        const itemTotals = SalesService.calculateSaleItemTotals({
          quantity: qty,
          unitCost: metrics.costPerUnit,
          unitPrice: prod.sellingPrice,
        });

        return {
          productId: prod.id,
          productName: prod.name,
          quantity: qty,
          unitCost: metrics.costPerUnit,
          unitPrice: prod.sellingPrice,
          totalPrice: itemTotals.totalPrice,
          unitProfit: itemTotals.unitProfit,
        } as SaleItem;
      })
      .filter((it): it is SaleItem => it !== null);
  }, [cartQuantities, products]);

  const stockShortfalls = useMemo(() => {
    if (stockConflictSeq === 0 || stockConflictSeq === dismissedConflictSeq) return [];
    return computeStockShortfalls(cartQuantities, products, batches);
  }, [stockConflictSeq, dismissedConflictSeq, cartQuantities, products, batches]);

  const handleAdjustToAvailable = () => {
    setCartQuantities((prev) => clampQuantitiesToAvailable(prev, batches));
    saleIdRef.current = `sale-${Date.now()}`;
    setDismissedConflictSeq(stockConflictSeq);
  };

  const taxRate = business.defaultTaxRate || 0;
  const { subtotal, totalCost, netProfit, taxAmount, totalAmount } =
    SalesService.calculateSaleTotals(saleItems, taxRate);

  const totalUnits = useMemo(() => {
    return Object.values(cartQuantities).reduce((acc, q) => acc + q, 0);
  }, [cartQuantities]);

  const changeAmount = useMemo(() => {
    if (paymentMethod !== 'Efectivo' || cashTendered <= 0) return 0;
    return Math.max(0, cashTendered - totalAmount);
  }, [paymentMethod, cashTendered, totalAmount]);

  // El mismo id en cada reintento: si la respuesta se pierde y la persona vuelve a
  // pulsar, el servidor reconoce la clave de idempotencia y no duplica la venta.
  const saleIdRef = useRef(`sale-${Date.now()}`);

  const handleConfirm = async () => {
    if (saleItems.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    const saleId = saleIdRef.current;
    const saleNum = `VTA-${String(salesCount + 1).padStart(3, '0')}`;

    const newSale: Sale = {
      id: saleId,
      saleNumber: saleNum,
      date: format(new Date(), 'yyyy-MM-dd'),
      customerName: customerName.trim() || 'Cliente Mostrador',
      customerPhone: customerPhone.trim(),
      customerEmail: '',
      items: saleItems,
      subtotal,
      taxRatePercent: taxRate,
      taxAmount,
      totalAmount,
      totalCost,
      netProfit,
      paymentMethod,
      paymentStatus: 'Pagado',
      deliveryDate: orderType === 'order' ? deliveryDate : undefined,
      notes:
        orderType === 'counter'
          ? 'Venta mostrador inmediata'
          : upsertTagDate('Encargo programado', 'Entrega', deliveryDate),
    };

    const ok = await onSaveSale(newSale);
    if (ok === false) {
      setIsSubmitting(false);
      return;
    }
    saleIdRef.current = `sale-${Date.now()}`;
    setTimeout(() => {
      setIsSubmitting(false);
      onClose();
    }, 400);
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
        className="bg-dc-card rounded-3xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border border-dc-border space-y-4 my-auto max-h-[95vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between pb-3 border-b border-dc-border">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-dc-input text-dc-accent flex items-center justify-center shadow-xs">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-dc-ink tracking-tight">
                  Comanda #{String(salesCount + 1).padStart(4, '0')}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-dc-input/80 text-dc-accent-ochre text-[10px] font-bold">
                  Pendiente Cobro
                </span>
              </div>
              <p className="text-xs text-dc-ink-muted font-mono">
                Turno de Obrador &bull; Vitrina Principal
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

        {/* Control Superior: Tipo de Comanda y Cliente */}
        <div className="flex flex-col bg-dc-card rounded-2xl p-3 sm:p-4 border border-dc-border shadow-xs gap-3">
          {/* Toggle Mostrador vs Encargo */}
          <div className="grid grid-cols-2 p-1 bg-dc-elevated rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setOrderType('counter')}
              className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                orderType === 'counter'
                  ? 'bg-dc-card text-dc-accent shadow-xs'
                  : 'text-dc-ink-muted hover:text-dc-ink'
              }`}
            >
              <Store className="w-4 h-4" />
              <span>Mostrador / Ya</span>
            </button>
            <button
              type="button"
              onClick={() => setOrderType('order')}
              className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                orderType === 'order'
                  ? 'bg-dc-card text-dc-accent shadow-xs'
                  : 'text-dc-ink-muted hover:text-dc-ink'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Encargo / Fecha</span>
            </button>
          </div>

          {orderType === 'order' && (
            <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-dc-warn-bg/60 border border-amber-300/60 text-xs">
              <label htmlFor="sale-delivery-date" className="font-bold text-dc-ink shrink-0">
                Fecha de entrega:
              </label>
              <input
                id="sale-delivery-date"
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-dc-border bg-dc-card text-dc-ink font-mono text-xs"
              />
            </div>
          )}

          {/* Asignación Rápida de Cliente */}
          <div className="flex flex-col gap-2 p-2.5 bg-dc-card rounded-xl border border-dc-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-dc-input flex items-center justify-center text-dc-accent">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-dc-ink">{customerName}</p>
                  <p className="text-[10px] text-dc-ink-muted">
                    {customerPhone ? `Tel: ${customerPhone}` : 'Venta rápida anónima'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCustomerEdit(!showCustomerEdit)}
                className="px-2.5 py-1 rounded-lg bg-dc-card border border-dc-border text-dc-accent text-xs font-semibold hover:bg-dc-elevated transition-colors cursor-pointer"
              >
                {showCustomerEdit ? 'Listo' : 'Editar cliente'}
              </button>
            </div>

            {showCustomerEdit && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-dc-border">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nombre del cliente..."
                  className="px-3 py-1.5 rounded-lg bg-dc-card border border-dc-border text-xs text-dc-ink outline-hidden"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Teléfono / WhatsApp (opcional)..."
                  className="px-3 py-1.5 rounded-lg bg-dc-card border border-dc-border text-xs text-dc-ink outline-hidden"
                />
              </div>
            )}
          </div>
        </div>

        {/* Vitrina del Obrador: Buscador y Filtros */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-black text-dc-ink flex items-center gap-1.5">
              <span>Vitrina del Obrador</span>
              <span className="w-2 h-2 rounded-full bg-[#6C855E]" />
            </h4>
            <span className="text-[11px] text-dc-ink-muted">
              {products.length} delicias disponibles
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center bg-dc-card px-3 py-2 rounded-xl border border-dc-border shadow-xs">
              <Search className="w-4 h-4 text-dc-ink-subtle mr-2 shrink-0" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por masa, tarta o código..."
                className="w-full bg-transparent border-none outline-hidden text-xs text-dc-ink placeholder:text-dc-ink-subtle"
              />
            </div>
          </div>

          {/* Categorías */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-dc-brand text-white shadow-xs'
                    : 'bg-dc-card text-dc-ink-muted hover:text-dc-ink border border-dc-border'
                }`}
              >
                {cat === 'todas' ? 'Todas' : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Lista de Productos en Vitrina con Steppers y Lotes */}
        <div className="flex flex-col gap-2.5 max-h-56 overflow-y-auto pr-1">
          {filteredProducts.map((prod, idx) => {
            const currentQty = cartQuantities[prod.id] || 0;
            const prodBatches = getProductBatches(prod.id);
            const totalStock = prodBatches.reduce(
              (acc, b) => acc + (b.totalUnitsProduced - b.unitsSold),
              0
            );
            const imgUrl = prod.imageUrl || PASTEL_IMGS[idx % PASTEL_IMGS.length] || PRODUCT_FALLBACK_SVG;

            return (
              <div
                key={prod.id}
                className="flex flex-col p-3 bg-dc-card rounded-2xl border border-dc-border shadow-xs gap-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={imgUrl}
                      alt={prod.name}
                      className="w-12 h-12 rounded-xl object-cover shrink-0 shadow-inner"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = PRODUCT_FALLBACK_SVG;
                      }}
                    />
                    <div className="truncate">
                      <h5 className="text-xs sm:text-sm font-bold text-dc-ink truncate">
                        {prod.name}
                      </h5>
                      <p className="text-xs font-black text-dc-accent font-mono">
                        {formatCurrency(prod.sellingPrice, business.currencySymbol)}
                      </p>
                    </div>
                  </div>

                  {/* Stepper Táctil */}
                  <div className="flex items-center bg-dc-card rounded-xl p-1 border border-dc-border gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleUpdateQty(prod.id, -1)}
                      disabled={currentQty === 0}
                      className="w-7 h-7 rounded-lg bg-dc-card flex items-center justify-center text-dc-ink shadow-xs active:scale-95 disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold font-mono text-dc-ink">
                      {currentQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateQty(prod.id, 1)}
                      className="w-7 h-7 rounded-lg bg-dc-brand text-white flex items-center justify-center shadow-xs active:scale-95 transition-transform cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Badges de Lotes si existen */}
                {prodBatches.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5 text-[10px]">
                    {prodBatches.slice(0, 2).map((b) => (
                      <span
                        key={b.id}
                        className="px-2 py-0.5 rounded-md bg-dc-elevated text-dc-accent font-mono border border-dc-border"
                      >
                        <strong>{b.batchCode}:</strong> {b.totalUnitsProduced - b.unitsSold} uds disp.
                      </span>
                    ))}
                    {totalStock > 0 && (
                      <span className="text-dc-ok-icon font-semibold flex items-center gap-1 ml-auto">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#6C855E]" />
                        {totalStock} en mostrador
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Detalle de Comanda Actual & FIFO Multi-Lote */}
        {saleItems.length > 0 && (
          <div className="flex flex-col bg-dc-card rounded-2xl p-3.5 border border-dc-border shadow-xs gap-2.5">
            <div className="flex items-center justify-between pb-1 border-b border-dc-border">
              <h4 className="text-xs font-bold text-dc-ink">
                Detalle de Comanda Actual
              </h4>
              <span className="text-[10px] text-dc-ink-muted font-mono">
                {saleItems.length} items ({totalUnits} uds)
              </span>
            </div>

            <div className="space-y-2">
              {saleItems.map((item) => {
                const prodBatches = getProductBatches(item.productId);
                return (
                  <div
                    key={item.productId}
                    className="p-2.5 bg-dc-card rounded-xl border border-dc-border space-y-1.5"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-xs font-bold text-dc-ink">
                          {item.productName}{' '}
                          <span className="text-dc-accent font-mono font-bold">
                            &times; {item.quantity}
                          </span>
                        </p>
                        <p className="text-[10px] text-dc-ink-muted">
                          Unitario: {formatCurrency(item.unitPrice, business.currencySymbol)}
                        </p>
                      </div>
                      <p className="text-xs font-black text-dc-ink font-mono">
                        {formatCurrency(item.totalPrice, business.currencySymbol)}
                      </p>
                    </div>

                    {/* FIFO banner if multiple batches */}
                    {prodBatches.length > 1 && item.quantity > 1 && prodBatches[0] && (
                      <div className="p-2 rounded-lg bg-dc-elevated text-[10px] font-mono space-y-0.5 border border-dc-border">
                        <span className="text-dc-accent font-bold flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> Asignación FIFO Automática de Lotes
                        </span>
                        <div className="text-dc-ink-muted">
                          &bull; Lote #{prodBatches[0].batchCode}: horneado {prodBatches[0].date}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Métodos de Pago y Totales */}
        <div className="flex flex-col bg-dc-card rounded-2xl p-4 border border-dc-border shadow-xs gap-3">
          <div className="flex justify-between items-baseline">
            <div>
              <span className="text-[10px] uppercase font-bold text-dc-ink-muted tracking-wider block">
                Total a Cobrar
              </span>
              <span className="text-2xl font-black text-dc-accent font-mono">
                {formatCurrency(totalAmount, business.currencySymbol)}
              </span>
            </div>
            {taxRate > 0 && (
              <span className="text-[10px] text-dc-ok-icon bg-dc-ok-bg/70 px-2 py-0.5 rounded-md font-bold">
                Impuesto Inc. ({taxRate}%)
              </span>
            )}
          </div>

          {/* Selector de Forma de Pago */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setPaymentMethod('Efectivo')}
              className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all cursor-pointer ${
                paymentMethod === 'Efectivo'
                  ? 'bg-dc-brand text-white border-dc-danger-border shadow-xs'
                  : 'bg-dc-card text-dc-ink-muted border-dc-border hover:bg-dc-elevated'
              }`}
            >
              <Banknote className="w-5 h-5 mb-0.5" />
              <span className="text-[11px] font-bold">Efectivo</span>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod('Tarjeta')}
              className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all cursor-pointer ${
                paymentMethod === 'Tarjeta'
                  ? 'bg-dc-brand text-white border-dc-danger-border shadow-xs'
                  : 'bg-dc-card text-dc-ink-muted border-dc-border hover:bg-dc-elevated'
              }`}
            >
              <CreditCard className="w-5 h-5 mb-0.5" />
              <span className="text-[11px] font-bold">Datáfono</span>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod('Transferencia')}
              className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all cursor-pointer ${
                paymentMethod === 'Transferencia'
                  ? 'bg-dc-brand text-white border-dc-danger-border shadow-xs'
                  : 'bg-dc-card text-dc-ink-muted border-dc-border hover:bg-dc-elevated'
              }`}
            >
              <Smartphone className="w-5 h-5 mb-0.5" />
              <span className="text-[11px] font-bold">Nequi/Transf.</span>
            </button>
          </div>

          {/* Si es efectivo: cálculo de cambio */}
          {paymentMethod === 'Efectivo' && (
            <div className="flex items-center justify-between p-2.5 bg-dc-card rounded-xl border border-dc-border gap-2">
              <div className="flex items-center gap-1.5 text-xs text-dc-ink-muted">
                <span>Paga con:</span>
                <input
                  type="number"
                  placeholder="0"
                  value={cashTendered || ''}
                  onChange={(e) => setCashTendered(Number(e.target.value))}
                  className="w-24 px-2 py-1 bg-dc-card border border-dc-border rounded-lg text-xs font-mono font-bold text-dc-ink outline-hidden"
                />
              </div>
              <div className="text-right">
                <span className="text-[10px] text-dc-ink-muted block">Cambio:</span>
                <span className="text-xs font-mono font-bold text-dc-ok-icon">
                  {formatCurrency(changeAmount, business.currencySymbol)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Aviso si algún producto del carrito se vende por debajo de su costo */}
        {saleItems.some((it) => it.unitCost > 0 && it.unitPrice < it.unitCost) && (
          <div
            role="status"
            className="rounded-2xl border border-amber-300 bg-dc-warn-bg px-3.5 py-2.5 text-xs font-semibold text-dc-ink"
          >
            ⚠️ Estás vendiendo{' '}
            {saleItems
              .filter((it) => it.unitCost > 0 && it.unitPrice < it.unitCost)
              .map((it) => it.productName)
              .join(', ')}{' '}
            por menos de lo que cuesta hacerlo.
          </div>
        )}

        {/* Aviso amable ante 409 INSUFFICIENT_STOCK */}
        {stockConflictSeq > 0 && stockConflictSeq !== dismissedConflictSeq && (
          <div
            role="alert"
            className="rounded-2xl border border-dc-danger-border bg-dc-danger-bg p-3.5 space-y-2 text-xs text-dc-danger-text"
          >
            {stockShortfalls.length > 0 ? (
              <>
                <p className="font-semibold text-sm">
                  {formatStockShortfallMessage(stockShortfalls)}
                </p>
                <button
                  type="button"
                  onClick={handleAdjustToAvailable}
                  className="min-h-[40px] px-4 py-1.5 rounded-xl bg-dc-brand hover:bg-dc-brand-hover text-white font-bold text-xs cursor-pointer transition-all"
                >
                  {stockShortfalls.some((s) => s.available > 0)
                    ? 'Sí, ajustar a lo disponible'
                    : 'Quitar agotados del carrito'}
                </button>
              </>
            ) : (
              <p className="font-semibold">
                Alguien vendió unidades al mismo tiempo. Revisa las cantidades antes de confirmar de nuevo.
              </p>
            )}
          </div>
        )}

        {/* Botón de Confirmación */}
        <button
          type="button"
          onClick={handleConfirm}
          disabled={saleItems.length === 0 || isSubmitting}
          className="w-full h-12 rounded-2xl bg-dc-brand hover:bg-dc-brand-hover text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md active:scale-98 transition-all disabled:opacity-50 cursor-pointer"
        >
          {isSubmitting ? (
            <span>Registrando venta...</span>
          ) : (
            <>
              <Check className="w-5 h-5" />
              <span>
                Confirmar Cobro ({formatCurrency(totalAmount, business.currencySymbol)})
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
