import React from 'react';
import { Calendar, Receipt, Trash2 } from 'lucide-react';
import { BusinessProfile, Sale } from '../../../entities';
import { formatCurrency, formatPercent } from '../../../shared/lib';

interface SaleRowProps {
  sale: Sale;
  business: BusinessProfile;
  onGenerateInvoiceFromSale: (sale: Sale) => void;
  onRequestDeleteSale: (sale: Sale) => void;
}

export const SaleRow: React.FC<SaleRowProps> = ({
  sale,
  business,
  onGenerateInvoiceFromSale,
  onRequestDeleteSale,
}) => {
  return (
    <tr className="hover:bg-[#fff1ec]/60 transition-colors">
      <td className="py-3.5 px-4">
        <div className="font-mono font-bold text-[#271812]">{sale.saleNumber}</div>
        <div className="text-[10px] text-[#564240] flex items-center gap-1 mt-0.5">
          <Calendar className="w-3 h-3 text-[#9e3b37]" />
          <span>{sale.date}</span>
        </div>
      </td>

      <td className="py-3.5 px-4">
        <div className="font-bold text-[#271812]">{sale.customerName}</div>
        {sale.customerPhone && <div className="text-[10px] text-[#564240]">{sale.customerPhone}</div>}
      </td>

      <td className="py-3.5 px-4">
        <div className="space-y-0.5 max-w-xs">
          {sale.items.map((it, idx) => (
            <div key={idx} className="text-[#564240] flex items-center justify-between gap-2">
              <span className="font-medium truncate text-[#271812]">{it.productName}</span>
              <span className="font-mono font-bold text-[#9e3b37] text-[11px] shrink-0">
                x{it.quantity}
              </span>
            </div>
          ))}
        </div>
      </td>

      <td className="py-3.5 px-4 text-right font-mono text-[#564240] font-medium">
        {formatCurrency(sale.totalCost, business.currencySymbol)}
      </td>

      <td className="py-3.5 px-4 text-right font-mono font-bold text-[#271812]">
        {formatCurrency(sale.subtotal, business.currencySymbol)}
      </td>

      <td className="py-3.5 px-4 text-right">
        <div className="font-mono font-bold text-[#49633e]">
          +{formatCurrency(sale.netProfit, business.currencySymbol)}
        </div>
        <span className="text-[10px] text-[#49633e] font-medium">
          {sale.subtotal > 0 ? formatPercent((sale.netProfit / sale.subtotal) * 100) : '0%'}
        </span>
      </td>

      <td className="py-3.5 px-4 text-center">
        <span
          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
            sale.paymentStatus === 'Pagado'
              ? 'bg-[#cdebbc]/60 text-[#092004] border border-[#cdebbc]'
              : 'bg-[#fec485]/40 text-[#805521] border border-[#fec485]'
          }`}
        >
          {sale.paymentStatus}
        </span>
        <div className="text-[10px] text-[#564240] mt-0.5">{sale.paymentMethod}</div>
      </td>

      <td className="py-3.5 px-4 text-center">
        <div className="flex items-center justify-center gap-1.5">
          <button
            onClick={() => onGenerateInvoiceFromSale(sale)}
            className="px-2.5 py-1 rounded-xl bg-[#fff1ec] hover:bg-[#fee2d8] text-[#271812] border border-[#f8ddd3] text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all active:scale-95"
            title="Generar Factura para esta venta"
          >
            <Receipt className="w-3.5 h-3.5 text-[#9e3b37]" />
            <span>Facturar</span>
          </button>
          <button
            type="button"
            onClick={() => onRequestDeleteSale(sale)}
            title="Eliminar venta"
            className="p-1.5 text-[#89716f] hover:text-[#ba1a1a] hover:bg-[#ffdad6]/50 rounded-lg transition-all active:scale-95 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
};
