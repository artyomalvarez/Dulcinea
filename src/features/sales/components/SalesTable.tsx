import React from 'react';
import { BusinessProfile, Sale } from '../../../entities';
import { SaleRow } from './SaleRow';

interface SalesTableProps {
  sales: Sale[];
  business: BusinessProfile;
  onGenerateInvoiceFromSale: (sale: Sale) => void;
  onRequestDeleteSale: (sale: Sale) => void;
}

export const SalesTable: React.FC<SalesTableProps> = ({
  sales,
  business,
  onGenerateInvoiceFromSale,
  onRequestDeleteSale,
}) => {
  return (
    <div className="bg-dc-card rounded-2xl border border-dc-border shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-dc-elevated border-b border-dc-border text-dc-ink-muted font-semibold uppercase text-[10px] tracking-wider">
              <th className="py-3.5 px-4">Folio / Fecha</th>
              <th className="py-3.5 px-4">Cliente</th>
              <th className="py-3.5 px-4">Productos / Cantidad</th>
              <th className="py-3.5 px-4 text-right">Costo Insumos</th>
              <th className="py-3.5 px-4 text-right">Venta (Subtotal)</th>
              <th className="py-3.5 px-4 text-right">Utilidad Neta</th>
              <th className="py-3.5 px-4 text-center">Pago</th>
              <th className="py-3.5 px-4 text-center">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8D2B5]/60">
            {sales.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-dc-ink-muted">
                  No se han registrado ventas. Haz clic en "+ Registrar venta" para anotar un pedido.
                </td>
              </tr>
            ) : (
              sales.map((sale) => (
                <SaleRow
                  key={sale.id}
                  sale={sale}
                  business={business}
                  onGenerateInvoiceFromSale={onGenerateInvoiceFromSale}
                  onRequestDeleteSale={onRequestDeleteSale}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
