import React, { useState } from 'react';
import {
  Plus,
  Search,
  Printer,
  Trash2,
  Calendar
} from 'lucide-react';
import { BusinessProfile, Invoice } from '../../../entities';
import { formatCurrency } from '../../../shared/lib';
import { ConfirmDialog } from '../../../shared/ui';

interface InvoiceListProps {
  invoices: Invoice[];
  business: BusinessProfile;
  onOpenCreateModal: () => void;
  onViewInvoice: (invoice: Invoice) => void;
  onDeleteInvoice: (id: string) => void;
  onUpdateInvoiceStatus: (id: string, status: Invoice['status']) => void;
}

export const InvoiceList: React.FC<InvoiceListProps> = ({
  invoices,
  business,
  onOpenCreateModal,
  onViewInvoice,
  onDeleteInvoice,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);

  const filtered = invoices.filter((inv) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      inv.invoiceNumber.toLowerCase().includes(term) ||
      inv.customerName.toLowerCase().includes(term) ||
      (inv.customerTaxId && inv.customerTaxId.toLowerCase().includes(term));
    const matchesStatus = statusFilter === 'todos' || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-dc-card p-5 rounded-2xl border border-dc-border shadow-xs">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-dc-ink font-serif">
            Facturas y Comprobantes Fiscales
          </h2>
          <p className="text-xs sm:text-sm text-dc-ink-muted">
            Genera comprobantes para tus clientes con desglose de productos, {business.taxName} y opción de imprimir o guardar en PDF.
          </p>
        </div>

        <button
          onClick={onOpenCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-dc-brand hover:bg-dc-brand-hover text-white font-bold text-xs sm:text-sm shadow-sm transition-all duration-150 active:scale-95 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-dc-accent" />
          <span>Nueva Factura</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-dc-card p-3.5 rounded-2xl border border-dc-border shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-dc-ink-subtle" />
          <input
            type="text"
            placeholder="Buscar por folio, cliente o NIT..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-dc-border bg-dc-card text-dc-ink placeholder:text-dc-ink-subtle focus:outline-none focus:ring-2 focus:ring-dc-brand/20 focus:border-dc-danger-border"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-dc-ink-muted font-medium">Estado:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs py-2 px-3 rounded-xl border border-dc-border bg-dc-card text-dc-ink focus:outline-none focus:border-dc-danger-border cursor-pointer"
          >
            <option value="todos">Todos los estados</option>
            <option value="Emitida">Emitida</option>
            <option value="Pagada">Pagada</option>
            <option value="Anulada">Anulada</option>
          </select>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-dc-card rounded-2xl border border-dc-border shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-dc-elevated border-b border-dc-border text-dc-ink-muted font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Folio / Fecha</th>
                <th className="py-3 px-4">Cliente / Nombre del Negocio</th>
                <th className="py-3 px-4">Conceptos</th>
                <th className="py-3 px-4 text-right">Subtotal</th>
                <th className="py-3 px-4 text-right">{business.taxName}</th>
                <th className="py-3 px-4 text-right">Total Facturado</th>
                <th className="py-3 px-4 text-center">Estado</th>
                <th className="py-3 px-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8D2B5]/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-dc-ink-muted">
                    No se encontraron facturas registradas.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-dc-elevated/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-dc-ink">{inv.invoiceNumber}</div>
                      <div className="text-[10px] text-dc-ink-muted flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3 text-dc-accent" />
                        <span>{inv.issueDate}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-dc-ink">{inv.customerName}</div>
                      {inv.customerTaxId && (
                        <div className="text-[10px] text-dc-ink-muted font-mono">{inv.customerTaxId}</div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="text-dc-ink-muted font-medium">
                        {inv.items.length} concepto(s)
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-dc-ink-muted">
                      {formatCurrency(inv.subtotal, business.currencySymbol)}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-dc-ink-muted">
                      {formatCurrency(inv.taxAmount, business.currencySymbol)}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono font-extrabold text-dc-accent">
                      {formatCurrency(inv.total, business.currencySymbol)}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          inv.status === 'Pagada'
                            ? 'bg-dc-ok-bg/60 text-dc-ok-text border border-[#E1E4D8]'
                            : inv.status === 'Emitida'
                            ? 'bg-dc-warn-bg/60 text-dc-accent border border-dc-border'
                            : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => onViewInvoice(inv)}
                          className="px-2.5 py-1 rounded-xl bg-dc-elevated hover:bg-dc-input text-dc-ink border border-dc-border font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-all active:scale-95 shadow-2xs"
                          title="Ver e Imprimir / Descargar PDF"
                        >
                          <Printer className="w-3.5 h-3.5 text-dc-accent" />
                          <span>Imprimir</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setInvoiceToDelete(inv)}
                          title="Eliminar factura"
                          className="p-1.5 text-dc-ink-subtle hover:text-dc-danger-text hover:bg-dc-danger-bg/70 rounded-lg transition-all active:scale-95 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(invoiceToDelete)}
        title="Eliminar comprobante fiscal"
        description={`¿Deseas eliminar permanentemente la factura ${invoiceToDelete?.invoiceNumber || ''} de ${invoiceToDelete?.customerName || ''}?`}
        confirmLabel="Sí, eliminar factura"
        variant="danger"
        onConfirm={() => {
          if (invoiceToDelete) {
            onDeleteInvoice(invoiceToDelete.id);
          }
        }}
        onCancel={() => setInvoiceToDelete(null)}
      />
    </div>
  );
};
