import React, { useEffect, useMemo, useState } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  isSameDay,
  parseISO,
} from 'date-fns';
import { es } from 'date-fns/locale';
import {
  X,
  Banknote,
  Calendar,
  Timer,
  Share2,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Trash2,
  Copy,
  MessageCircle,
  Download,
  Volume2,
} from 'lucide-react';
import { toast } from 'sonner';
import type { BusinessProfile, Product, Sale } from '../../entities';
import { formatCurrency } from '../../shared/lib';
import { PRODUCT_FALLBACK_SVG, useModalA11y } from '../../shared/ui';
import {
  buildDailyCashClose,
  buildDailyCloseShareText,
  buildStorefrontCatalogJson,
  buildWhatsAppCatalogText,
  extractScheduledOrders,
} from './operationsUtils';

export type WorkshopToolTab = 'close' | 'orders' | 'timers' | 'catalog';

export interface OvenTimerItem {
  id: string;
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
}

const TIMERS_KEY = 'dulcinea_oven_timers_v1';

function playOvenBell() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [880, 1174].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.18, ctx.currentTime + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.22 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.22);
      osc.stop(ctx.currentTime + idx * 0.22 + 0.35);
    });
  } catch {
    // Web Audio bloqueado por políticas de reproducción
  }
}

function formatMMSS(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface WorkshopToolsModalProps {
  isOpen: boolean;
  initialTab?: WorkshopToolTab;
  onClose: () => void;
  business: BusinessProfile;
  products: Product[];
  sales: Sale[];
}

export const WorkshopToolsModal: React.FC<WorkshopToolsModalProps> = ({
  isOpen,
  initialTab = 'close',
  onClose,
  business,
  products,
  sales,
}) => {
  const [tab, setTab] = useState<WorkshopToolTab>(initialTab);

  // 5.1 Cierre de caja
  const [closeDate, setCloseDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [countedCashRaw, setCountedCashRaw] = useState('');

  // 5.2 Encargos calendario
  const [selectedDay, setSelectedDay] = useState(() => new Date());

  // 5.3 Temporizadores de horno
  const [timers, setTimers] = useState<OvenTimerItem[]>(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(TIMERS_KEY) : null;
      return raw ? (JSON.parse(raw) as OvenTimerItem[]) : [];
    } catch {
      return [];
    }
  });
  const [newTimerLabel, setNewTimerLabel] = useState('');
  const [newTimerMinutes, setNewTimerMinutes] = useState(15);

  // 5.4 Catálogo WhatsApp
  const [selectedCatalogIds, setSelectedCatalogIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    const initialMap: Record<string, boolean> = {};
    products.forEach((p) => {
      initialMap[p.id] = true;
    });
    setSelectedCatalogIds(initialMap);
  }, [isOpen, initialTab, products]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TIMERS_KEY, JSON.stringify(timers));
    } catch {
      // Almacenamiento restringido
    }
  }, [timers]);

  useEffect(() => {
    if (!timers.some((t) => t.running)) return;
    const interval = window.setInterval(() => {
      setTimers((prev) =>
        prev.map((t) => {
          if (!t.running) return t;
          if (t.remainingSeconds <= 1) {
            playOvenBell();
            toast.warning(`¡Horno listo! Terminó "${t.label}".`, { duration: 10000 });
            return { ...t, remainingSeconds: 0, running: false };
          }
          return { ...t, remainingSeconds: t.remainingSeconds - 1 };
        })
      );
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timers]);

  useModalA11y(isOpen, onClose);

  const closeSummary = useMemo(() => buildDailyCashClose(sales, closeDate), [sales, closeDate]);
  const countedCash = countedCashRaw.trim() === '' ? null : Number(countedCashRaw);
  const cashDifference =
    countedCash !== null && Number.isFinite(countedCash)
      ? Math.round((countedCash - closeSummary.cashTotal) * 100) / 100
      : null;

  const scheduledOrders = useMemo(() => extractScheduledOrders(sales), [sales]);
  const monthDays = useMemo(() => {
    const start = startOfMonth(selectedDay);
    const end = endOfMonth(selectedDay);
    return eachDayOfInterval({ start, end });
  }, [selectedDay]);
  const leadingEmptyDays = useMemo(() => {
    const first = startOfMonth(selectedDay);
    return (getDay(first) + 6) % 7; // Lunes = 0
  }, [selectedDay]);

  const ordersOnSelectedDay = useMemo(() => {
    const key = format(selectedDay, 'yyyy-MM-dd');
    return scheduledOrders.filter((o) => o.deliveryDate === key);
  }, [scheduledOrders, selectedDay]);

  const activeCatalogProducts = useMemo(
    () => products.filter((p) => selectedCatalogIds[p.id] !== false),
    [products, selectedCatalogIds]
  );
  const catalogPreviewText = useMemo(
    () => buildWhatsAppCatalogText(activeCatalogProducts, business),
    [activeCatalogProducts, business]
  );

  if (!isOpen) return null;

  const addTimer = (label: string, minutes: number) => {
    const secs = Math.max(1, Math.round(minutes)) * 60;
    setTimers((prev) => [
      ...prev,
      {
        id: `timer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: label.trim() || `Horneada (${minutes} min)`,
        totalSeconds: secs,
        remainingSeconds: secs,
        running: true,
      },
    ]);
    setNewTimerLabel('');
  };

  const downloadStorefrontJson = () => {
    const payload = buildStorefrontCatalogJson(activeCatalogProducts, business);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `catalogo-${format(new Date(), 'yyyy-MM-dd')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Catálogo JSON descargado para tu tienda web / Next.js.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-dc-card rounded-3xl max-w-4xl w-full my-auto shadow-2xl border border-dc-border flex flex-col max-h-[92vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-dc-sidebar text-white flex items-center justify-between border-b border-dc-sidebar-border shrink-0">
          <div>
            <h3 className="text-lg sm:text-xl font-bold font-serif">Herramientas del Obrador</h3>
            <p className="text-xs text-[#C2C3B8]">
              Cierre diario, calendario de encargos, horno y catálogo para clientes
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar herramientas"
            className="w-9 h-9 rounded-xl bg-dc-sidebar-btn hover:bg-dc-sidebar-btn-hover flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pestañas */}
        <div className="flex gap-1.5 p-3 bg-dc-elevated border-b border-dc-border overflow-x-auto shrink-0">
          {(
            [
              { id: 'close', label: 'Cierre de caja', icon: Banknote },
              { id: 'orders', label: `Encargos (${scheduledOrders.length})`, icon: Calendar },
              {
                id: 'timers',
                label: `Horno (${timers.filter((t) => t.running).length})`,
                icon: Timer,
              },
              { id: 'catalog', label: 'Catálogo WhatsApp', icon: Share2 },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-all ${
                  active
                    ? 'bg-dc-brand text-white shadow-xs'
                    : 'bg-dc-card text-dc-ink-muted hover:text-dc-ink border border-dc-border'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* 5.1 CIERRE DE CAJA */}
          {tab === 'close' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-base font-bold text-dc-ink">Cierre del día</h4>
                  <p className="text-xs text-dc-ink-muted">
                    Efectivo vs transferencia vs tarjeta según tus ventas registradas.
                  </p>
                </div>
                <input
                  type="date"
                  value={closeDate}
                  onChange={(e) => setCloseDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-dc-border bg-dc-card text-dc-ink font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-dc-elevated border border-dc-border">
                  <span className="text-xs text-dc-ink-muted block">Efectivo</span>
                  <strong className="text-xl font-mono text-dc-ink">
                    {formatCurrency(closeSummary.cashTotal, business.currencySymbol)}
                  </strong>
                </div>
                <div className="p-4 rounded-2xl bg-dc-elevated border border-dc-border">
                  <span className="text-xs text-dc-ink-muted block">Transferencia / Nequi</span>
                  <strong className="text-xl font-mono text-dc-ink">
                    {formatCurrency(closeSummary.transferTotal, business.currencySymbol)}
                  </strong>
                </div>
                <div className="p-4 rounded-2xl bg-dc-elevated border border-dc-border">
                  <span className="text-xs text-dc-ink-muted block">Tarjeta / Otros</span>
                  <strong className="text-xl font-mono text-dc-ink">
                    {formatCurrency(
                      closeSummary.cardTotal + closeSummary.otherTotal,
                      business.currencySymbol
                    )}
                  </strong>
                </div>
                <div className="p-4 rounded-2xl bg-dc-brand text-white">
                  <span className="text-xs text-[#E8D2B5] block">
                    Total ({closeSummary.salesCount} ventas)
                  </span>
                  <strong className="text-xl font-mono">
                    {formatCurrency(closeSummary.grandTotal, business.currencySymbol)}
                  </strong>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-dc-elevated border border-dc-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <label htmlFor="counted-cash" className="text-xs font-bold text-dc-ink block">
                    ¿Cuánto efectivo contaste en la caja? (Opcional)
                  </label>
                  <input
                    id="counted-cash"
                    type="number"
                    placeholder="0"
                    value={countedCashRaw}
                    onChange={(e) => setCountedCashRaw(e.target.value)}
                    className="w-48 px-3 py-2 rounded-xl border border-dc-border bg-dc-card font-mono text-sm text-dc-ink"
                  />
                </div>
                {cashDifference !== null && (
                  <div
                    className={`px-4 py-2.5 rounded-xl text-sm font-bold ${
                      cashDifference === 0
                        ? 'bg-dc-ok-bg text-dc-ok-text'
                        : 'bg-dc-danger-bg text-dc-danger-text'
                    }`}
                  >
                    {cashDifference === 0
                      ? '✔ Caja cuadrada exactamente'
                      : cashDifference > 0
                      ? `Sobrante: +${formatCurrency(cashDifference, business.currencySymbol)}`
                      : `Faltante: ${formatCurrency(cashDifference, business.currencySymbol)}`}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const txt = buildDailyCloseShareText(
                      closeSummary,
                      business.businessName,
                      business.currencySymbol,
                      countedCash
                    );
                    navigator.clipboard.writeText(txt);
                    toast.success('Resumen de cierre copiado.');
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-dc-border bg-dc-card text-dc-ink font-bold text-xs inline-flex items-center gap-2 cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                  <span>Copiar cierre</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const txt = buildDailyCloseShareText(
                      closeSummary,
                      business.businessName,
                      business.currencySymbol,
                      countedCash
                    );
                    window.open(
                      `https://api.whatsapp.com/send?text=${encodeURIComponent(txt)}`,
                      '_blank',
                      'noopener,noreferrer'
                    );
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-xs inline-flex items-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Enviar cierre por WhatsApp</span>
                </button>
              </div>
            </div>
          )}

          {/* 5.2 ENCARGOS EN CALENDARIO */}
          {tab === 'orders' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-dc-ink capitalize">
                    {format(selectedDay, 'MMMM yyyy', { locale: es })}
                  </h4>
                  <span className="text-xs text-dc-ink-muted">
                    Toca un día para ver entregas
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-dc-ink-muted">
                  {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: leadingEmptyDays }).map((_, i) => (
                    <div key={`empty-${i}`} />
                  ))}
                  {monthDays.map((day) => {
                    const dayKey = format(day, 'yyyy-MM-dd');
                    const count = scheduledOrders.filter((o) => o.deliveryDate === dayKey).length;
                    const active = isSameDay(day, selectedDay);
                    return (
                      <button
                        key={dayKey}
                        type="button"
                        onClick={() => setSelectedDay(day)}
                        className={`h-11 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center cursor-pointer transition-all ${
                          active
                            ? 'bg-dc-brand text-white border-dc-brand'
                            : count > 0
                            ? 'bg-dc-warn-bg border-amber-300 text-dc-ink'
                            : 'bg-dc-elevated border-dc-border text-dc-ink-muted hover:text-dc-ink'
                        }`}
                      >
                        <span>{format(day, 'd')}</span>
                        {count > 0 && (
                          <span className="text-[9px] font-mono font-bold leading-none">
                            {count} ped.
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-dc-ink">
                  Entregas del {format(selectedDay, 'dd/MM/yyyy')}
                </h4>
                {ordersOnSelectedDay.length === 0 ? (
                  <p className="p-4 rounded-2xl bg-dc-elevated border border-dc-border text-xs text-dc-ink-muted">
                    No hay encargos programados para este día. Al registrar una venta elige{' '}
                    <strong>Encargo / Fecha</strong> para agendarla aquí.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {ordersOnSelectedDay.map(({ sale }) => (
                      <div
                        key={sale.id}
                        className="p-3.5 rounded-2xl bg-dc-elevated border border-dc-border space-y-1 text-xs"
                      >
                        <div className="flex items-center justify-between font-bold text-dc-ink">
                          <span>{sale.customerName}</span>
                          <span className="font-mono text-dc-accent">
                            {formatCurrency(sale.totalAmount, business.currencySymbol)}
                          </span>
                        </div>
                        <p className="text-dc-ink-muted">
                          {sale.items.map((it) => `${it.quantity}× ${it.productName}`).join(', ')}
                        </p>
                        {sale.customerPhone && (
                          <p className="text-[11px] font-mono text-dc-ink-muted">
                            Tel: {sale.customerPhone}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {scheduledOrders.length > 0 && (
                  <div className="pt-2 border-t border-dc-border space-y-1.5">
                    <span className="text-[11px] font-bold uppercase text-dc-ink-muted block">
                      Todos los encargos ({scheduledOrders.length})
                    </span>
                    <div className="max-h-36 overflow-y-auto space-y-1">
                      {scheduledOrders.map(({ sale, deliveryDate }) => (
                        <button
                          key={sale.id}
                          type="button"
                          onClick={() => setSelectedDay(parseISO(deliveryDate))}
                          className="w-full px-3 py-2 rounded-xl bg-dc-card hover:bg-dc-hover border border-dc-border flex items-center justify-between text-xs cursor-pointer"
                        >
                          <span className="font-semibold text-dc-ink truncate">
                            {deliveryDate} · {sale.customerName}
                          </span>
                          <span className="font-mono text-dc-accent shrink-0">
                            {formatCurrency(sale.totalAmount, business.currencySymbol)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5.3 TEMPORIZADORES DE HORNO */}
          {tab === 'timers' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Galletas', min: 12 },
                  { label: 'Cupcakes', min: 20 },
                  { label: 'Bizcocho', min: 35 },
                  { label: 'Pan / Hojaldre', min: 25 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => addTimer(preset.label, preset.min)}
                    className="px-3.5 py-2 rounded-xl bg-dc-elevated hover:bg-dc-hover border border-dc-border text-xs font-bold text-dc-ink inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-dc-accent" />
                    <span>
                      {preset.label} ({preset.min}m)
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 items-end bg-dc-elevated p-3.5 rounded-2xl border border-dc-border">
                <div className="flex-1 min-w-[160px]">
                  <label className="text-[11px] font-bold text-dc-ink-muted block mb-1">
                    Nombre de la bandeja / receta
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Bandeja 2 Brownies"
                    value={newTimerLabel}
                    onChange={(e) => setNewTimerLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-dc-border bg-dc-card text-xs text-dc-ink"
                  />
                </div>
                <div className="w-28">
                  <label className="text-[11px] font-bold text-dc-ink-muted block mb-1">
                    Minutos
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={newTimerMinutes}
                    onChange={(e) => setNewTimerMinutes(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2 rounded-xl border border-dc-border bg-dc-card font-mono text-xs text-dc-ink"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => addTimer(newTimerLabel, newTimerMinutes)}
                  className="min-h-[38px] px-4 py-2 rounded-xl bg-dc-brand hover:bg-dc-brand-hover text-white font-bold text-xs cursor-pointer"
                >
                  Iniciar reloj
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {timers.map((t) => {
                  const pct =
                    t.totalSeconds > 0
                      ? Math.round((t.remainingSeconds / t.totalSeconds) * 100)
                      : 0;
                  const finished = t.remainingSeconds === 0;
                  return (
                    <div
                      key={t.id}
                      className={`p-4 rounded-2xl border space-y-3 ${
                        finished
                          ? 'bg-dc-danger-bg border-dc-danger-border'
                          : 'bg-dc-card border-dc-border'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-dc-ink truncate">{t.label}</span>
                        <span className="text-2xl font-mono font-extrabold text-dc-accent">
                          {formatMMSS(t.remainingSeconds)}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-dc-elevated overflow-hidden">
                        <div
                          className="h-full bg-dc-brand transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setTimers((prev) =>
                                prev.map((x) =>
                                  x.id === t.id ? { ...x, running: !x.running } : x
                                )
                              )
                            }
                            className="px-3 py-1.5 rounded-xl bg-dc-brand text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            {t.running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                            <span>{t.running ? 'Pausar' : 'Seguir'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setTimers((prev) =>
                                prev.map((x) =>
                                  x.id === t.id
                                    ? { ...x, remainingSeconds: x.remainingSeconds + 60 }
                                    : x
                                )
                              )
                            }
                            className="px-2.5 py-1.5 rounded-xl border border-dc-border text-xs font-bold text-dc-ink cursor-pointer"
                          >
                            +1m
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setTimers((prev) =>
                                prev.map((x) =>
                                  x.id === t.id
                                    ? { ...x, remainingSeconds: x.totalSeconds, running: false }
                                    : x
                                )
                              )
                            }
                            aria-label="Reiniciar"
                            className="p-1.5 rounded-xl border border-dc-border text-dc-ink-muted cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTimers((prev) => prev.filter((x) => x.id !== t.id))}
                          aria-label="Eliminar reloj"
                          className="p-1.5 rounded-xl text-dc-danger-text hover:bg-dc-danger-bg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {timers.length === 0 && (
                  <div className="sm:col-span-2 p-6 text-center text-xs text-dc-ink-muted bg-dc-elevated rounded-2xl border border-dc-border">
                    <Volume2 className="w-6 h-6 mx-auto mb-1 text-dc-accent" />
                    Elige un preset arriba para iniciar uno o varios relojes a la vez.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5.4 CATÁLOGO WHATSAPP + NEXT.JS EXPORT */}
          {tab === 'catalog' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2.5">
                <h4 className="text-sm font-bold text-dc-ink">
                  Elige qué productos incluir ({activeCatalogProducts.length}/{products.length})
                </h4>
                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {products.map((prod) => {
                    const checked = selectedCatalogIds[prod.id] !== false;
                    return (
                      <label
                        key={prod.id}
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-dc-elevated border border-dc-border cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedCatalogIds((prev) => ({
                                ...prev,
                                [prod.id]: e.target.checked,
                              }))
                            }
                            className="w-4 h-4 accent-[#590907]"
                          />
                          <img
                            src={prod.imageUrl || PRODUCT_FALLBACK_SVG}
                            alt={prod.name}
                            className="w-9 h-9 rounded-lg object-cover shrink-0"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = PRODUCT_FALLBACK_SVG;
                            }}
                          />
                          <span className="text-xs font-bold text-dc-ink truncate">{prod.name}</span>
                        </div>
                        <span className="font-mono text-xs font-bold text-dc-accent shrink-0">
                          {formatCurrency(prod.sellingPrice, business.currencySymbol)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-bold text-dc-ink">Vista previa para compartir</h4>
                <textarea
                  readOnly
                  rows={10}
                  value={catalogPreviewText}
                  className="w-full p-3 rounded-2xl border border-dc-border bg-dc-elevated font-sans text-xs text-dc-ink"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(catalogPreviewText);
                      toast.success('Catálogo copiado.');
                    }}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl border border-dc-border bg-dc-card text-dc-ink font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                    <span>Copiar texto</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      window.open(
                        `https://api.whatsapp.com/send?text=${encodeURIComponent(catalogPreviewText)}`,
                        '_blank',
                        'noopener,noreferrer'
                      )
                    }
                    className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Compartir por WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={downloadStorefrontJson}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl bg-dc-brand hover:bg-dc-brand-hover text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>JSON Next.js</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
