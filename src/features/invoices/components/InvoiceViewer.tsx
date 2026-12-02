import React from 'react';
import {
  Printer,
  X,
  CheckCircle2,
  Share2,
  QrCode,
  Sparkles,
  Store,
  Check,
} from 'lucide-react';
import { BusinessProfile, Invoice } from '../../../entities';
import { formatCurrency } from '../../../shared/lib';
import { DulcineaLogoIcon, useModalA11y } from '../../../shared/ui';

interface InvoiceViewerProps {
  invoice: Invoice;
  business: BusinessProfile;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus?: (status: Invoice['status']) => void;
}

export const InvoiceViewer: React.FC<InvoiceViewerProps> = ({
  invoice,
  business,
  isOpen,
  onClose,
  onUpdateStatus,
}) => {
  useModalA11y(isOpen, onClose);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleShareWhatsApp = () => {
    let msg = `*COMPROBANTE ${invoice.invoiceNumber} - ${business.businessName || 'Dulcinea'}*\n`;
    msg += `Cliente: ${invoice.customerName}\n`;
    msg += `Fecha: ${invoice.issueDate}\n`;
    msg += `--------------------------------\n`;
    invoice.items.forEach((it) => {
      msg += `${it.quantity}x ${it.description} - ${formatCurrency(it.amount, business.currencySymbol)}\n`;
    });
    msg += `--------------------------------\n`;
    msg += `*TOTAL: ${formatCurrency(invoice.total, business.currencySymbol)}*\n`;
    msg += `Estado: ${invoice.status.toUpperCase()}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-[#fff8f6] rounded-3xl max-w-xl w-full my-auto shadow-2xl border border-[#fee2d8] overflow-hidden flex flex-col max-h-[96vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Controls Bar (Hidden on print) */}
        <div className="px-5 py-3.5 bg-[#271812] text-white flex items-center justify-between no-print shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[#fec485] font-bold text-sm">
              {invoice.invoiceNumber}
            </span>
            <span
              className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${
                invoice.status === 'Pagada'
                  ? 'bg-[#cdebbc] text-[#092004]'
                  : 'bg-[#ffddbb] text-[#653e0b]'
              }`}
            >
              {invoice.status}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onUpdateStatus && invoice.status !== 'Pagada' && (
              <button
                type="button"
                onClick={() => onUpdateStatus('Pagada')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#49633e] hover:bg-[#344d2a] text-white text-xs font-bold transition-all cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Marcar Pagada</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#9e3b37] hover:bg-[#822624] text-white font-bold text-xs transition-all shadow-xs cursor-pointer"
              title="Imprimir ticket térmico u 80mm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Imprimir Ticket</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-white/70 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Artisanal Digital Ticket Card with Perforated Edge */}
        <div className="overflow-y-auto p-4 sm:p-6 text-xs printable-invoice bg-[#fff8f6]">
          <div className="relative w-full rounded-2xl bg-white shadow-md border border-[#fee2d8] overflow-hidden">
            {/* Top Warm Accent Bar */}
            <div className="h-2 w-full bg-gradient-to-r from-[#9e3b37] via-[#fec485] to-[#9e3b37]" />

            {/* Ticket Header & Bakery Identity */}
            <div className="p-5 text-center flex flex-col items-center">
              <DulcineaLogoIcon size={52} className="rounded-2xl shadow-xs mb-2.5" />
              <h1 className="text-2xl font-black text-[#9e3b37] tracking-tight leading-tight font-serif">
                {business.businessName || 'Dulcinea'}
              </h1>
              <p className="text-[11px] uppercase tracking-widest text-[#805521] font-bold mt-0.5">
                {business.tagline || 'Taller de Masas & Obrador'}
              </p>
              <div className="mt-2.5 flex flex-col items-center text-[#564240] text-[11px] space-y-0.5">
                <span>NIT {business.taxId || '901.482.910-4'} &bull; Régimen Simplificado</span>
                <span>{business.address || 'Calle 140 # 11-45'}, {business.city || 'Bogotá'}</span>
                <span className="font-medium text-[#271812]">WhatsApp: {business.phone || '+57 312 450 8920'}</span>
              </div>
            </div>

            {/* Perforated Separation Line 1 */}
            <div className="relative flex items-center justify-between px-2 my-1">
              <div className="w-4 h-8 rounded-r-full bg-[#fff8f6] border-y border-r border-[#fee2d8]" />
              <div className="flex-1 mx-2 border-b-2 border-dashed border-[#89716f]/40 h-0" />
              <div className="w-4 h-8 rounded-l-full bg-[#fff8f6] border-y border-l border-[#fee2d8]" />
            </div>

            {/* Order Metadata Bento */}
            <div className="px-5 py-2">
              <div className="bg-[#fff8f6] rounded-xl p-3 grid grid-cols-2 gap-2 text-left border border-[#f8ddd3]">
                <div className="flex flex-col">
                  <span className="text-[10px] text-[#564240] uppercase font-bold">Nº Ticket</span>
                  <span className="text-xs font-black text-[#9e3b37] font-mono">
                    {invoice.invoiceNumber}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] text-[#564240] uppercase font-bold">Fecha &amp; Hora</span>
                  <span className="text-xs font-semibold text-[#271812]">
                    {invoice.issueDate}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] text-[#564240] uppercase font-bold">Atendido por</span>
                  <span className="text-xs font-medium text-[#271812] truncate">
                    Chef de Obrador
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] text-[#564240] uppercase font-bold">Cliente</span>
                  <span className="text-xs font-medium text-[#271812] truncate">
                    {invoice.customerName}
                  </span>
                </div>
              </div>
            </div>

            {/* Itemized Breakdown with Batch Badges */}
            <div className="px-5 pt-2 pb-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#fee2d8] text-[10px] uppercase font-bold tracking-wider text-[#564240]">
                <span>Detalle de Productos</span>
                <span>Subtotal</span>
              </div>

              <div className="divide-y divide-[#f8ddd3]">
                {invoice.items.map((item, idx) => (
                  <div key={idx} className="py-2.5">
                    <div className="flex justify-between items-baseline gap-2">
                      <div className="flex items-center gap-1.5 flex-1 min-w-0">
                        <span className="text-xs font-black text-[#9e3b37] font-mono">
                          {item.quantity}&times;
                        </span>
                        <span className="text-xs font-bold text-[#271812] truncate">
                          {item.description}
                        </span>
                      </div>
                      <span className="text-xs font-black text-[#271812] font-mono whitespace-nowrap">
                        {formatCurrency(item.amount, business.currencySymbol)}
                      </span>
                    </div>

                    <div className="mt-1 pl-4 flex flex-col gap-0.5 text-[10px] text-[#564240]">
                      <span className="font-mono text-[#805521]">
                        &bull; Unitario: {formatCurrency(item.unitPrice, business.currencySymbol)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Perforated Separation Line 2 */}
            <div className="relative flex items-center justify-between px-2 my-1">
              <div className="w-4 h-8 rounded-r-full bg-[#fff8f6] border-y border-r border-[#fee2d8]" />
              <div className="flex-1 mx-2 border-b-2 border-dashed border-[#89716f]/40 h-0" />
              <div className="w-4 h-8 rounded-l-full bg-[#fff8f6] border-y border-l border-[#fee2d8]" />
            </div>

            {/* Financial Summary & Totals */}
            <div className="px-5 py-3">
              <div className="bg-[#fff8f6] rounded-xl p-3.5 border border-[#fee2d8] space-y-2">
                <div className="flex justify-between items-center text-xs text-[#564240]">
                  <span>Subtotal neto:</span>
                  <span className="font-mono font-bold text-[#271812]">
                    {formatCurrency(invoice.subtotal, business.currencySymbol)}
                  </span>
                </div>

                {invoice.taxAmount > 0 && (
                  <div className="flex justify-between items-center text-xs text-[#564240]">
                    <span>{business.taxName || 'Impoconsumo'} ({invoice.taxRatePercent}%):</span>
                    <span className="font-mono font-bold text-[#271812]">
                      {formatCurrency(invoice.taxAmount, business.currencySymbol)}
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t border-[#fee2d8] flex justify-between items-baseline">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#564240] block">
                      Total Cobrado
                    </span>
                    <span className="text-xl font-black text-[#9e3b37] font-mono leading-none">
                      {formatCurrency(invoice.total, business.currencySymbol)}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#cdebbc] text-[#092004]">
                    {invoice.paymentMethod || 'Efectivo'} &bull; Pagado
                  </span>
                </div>
              </div>
            </div>

            {/* QR Code & Fiscal Footnote */}
            <div className="px-5 pb-5 pt-1 text-center flex flex-col items-center gap-2">
              <div className="w-20 h-20 bg-white p-1.5 rounded-xl border border-[#fee2d8] shadow-xs flex items-center justify-center">
                <QrCode className="w-16 h-16 text-[#271812]" />
              </div>
              <span className="font-mono text-[9px] text-[#89716f] tracking-widest uppercase">
                TKT-DUL-{invoice.invoiceNumber.replace(/\D/g, '') || '1043'}-SEC89
              </span>
              <p className="text-[10px] text-[#564240] max-w-xs">
                {business.invoiceFooterMessage ||
                  '¡Gracias por preferir Dulcinea! Horneamos cada lote con amor, mantequilla pura e ingredientes de primera calidad.'}
              </p>
            </div>
          </div>

          {/* Action Stack (Hidden on print) */}
          <div className="mt-4 flex flex-col gap-2.5 no-print">
            <button
              type="button"
              onClick={handlePrint}
              className="w-full h-11 bg-[#9e3b37] hover:bg-[#822624] text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md active:scale-98 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Ticket Térmico (80mm / PDF)</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="h-10 bg-white border border-[#fee2d8] text-[#271812] hover:bg-[#fff8f6] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 active:scale-98 transition-all cursor-pointer shadow-xs"
              >
                <Share2 className="w-4 h-4 text-[#49633e]" />
                <span>Enviar WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="h-10 bg-[#fee2d8] hover:bg-[#f8ddd3] text-[#271812] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 active:scale-98 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-[#9e3b37]" />
                <span>Cerrar</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
