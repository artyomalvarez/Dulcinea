import type { BusinessProfile, Product, Sale } from '../../entities';
import { formatCurrency, getSaleDeliveryDate } from '../../shared/lib';

export interface DailyCloseSummary {
  date: string;
  salesCount: number;
  cashTotal: number;
  transferTotal: number;
  cardTotal: number;
  otherTotal: number;
  grandTotal: number;
  totalProfit: number;
}

export function buildDailyCashClose(sales: Sale[], date: string): DailyCloseSummary {
  const daySales = sales.filter((s) => s.date === date);
  let cashTotal = 0;
  let transferTotal = 0;
  let cardTotal = 0;
  let otherTotal = 0;
  let totalProfit = 0;

  for (const s of daySales) {
    totalProfit += s.netProfit || 0;
    if (s.paymentMethod === 'Efectivo') cashTotal += s.totalAmount;
    else if (s.paymentMethod === 'Transferencia') transferTotal += s.totalAmount;
    else if (s.paymentMethod === 'Tarjeta') cardTotal += s.totalAmount;
    else otherTotal += s.totalAmount;
  }

  const round2 = (n: number) => Math.round(n * 100) / 100;
  return {
    date,
    salesCount: daySales.length,
    cashTotal: round2(cashTotal),
    transferTotal: round2(transferTotal),
    cardTotal: round2(cardTotal),
    otherTotal: round2(otherTotal),
    grandTotal: round2(cashTotal + transferTotal + cardTotal + otherTotal),
    totalProfit: round2(totalProfit),
  };
}

export function buildDailyCloseShareText(
  summary: DailyCloseSummary,
  businessName: string,
  currencySymbol: string,
  countedCash?: number | null
): string {
  const lines = [
    `*CIERRE DE CAJA — ${businessName || 'Dulcinea'}*`,
    `Fecha: ${summary.date}`,
    `Ventas del día: ${summary.salesCount}`,
    `- Efectivo: ${formatCurrency(summary.cashTotal, currencySymbol)}`,
    `- Transferencia / Nequi: ${formatCurrency(summary.transferTotal, currencySymbol)}`,
    `- Tarjeta: ${formatCurrency(summary.cardTotal, currencySymbol)}`,
  ];
  if (summary.otherTotal > 0) {
    lines.push(`- Otros medios: ${formatCurrency(summary.otherTotal, currencySymbol)}`);
  }
  lines.push(`*Total del día:* ${formatCurrency(summary.grandTotal, currencySymbol)}`);
  if (typeof countedCash === 'number' && Number.isFinite(countedCash)) {
    const diff = Math.round((countedCash - summary.cashTotal) * 100) / 100;
    const diffLabel = diff === 0 ? 'Cuadre exacto' : diff > 0 ? `Sobrante +${formatCurrency(diff, currencySymbol)}` : `Faltante ${formatCurrency(diff, currencySymbol)}`;
    lines.push(`*Efectivo contado:* ${formatCurrency(countedCash, currencySymbol)} (${diffLabel})`);
  }
  return lines.join('\n');
}

export interface ScheduledOrderEntry {
  sale: Sale;
  deliveryDate: string;
}

export function extractScheduledOrders(sales: Sale[]): ScheduledOrderEntry[] {
  const entries: ScheduledOrderEntry[] = [];
  for (const sale of sales) {
    const deliveryDate = getSaleDeliveryDate(sale);
    if (deliveryDate) {
      entries.push({ sale, deliveryDate });
    }
  }
  return entries.sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate));
}

export function buildWhatsAppCatalogText(
  products: Product[],
  business: BusinessProfile
): string {
  const name = business.businessName || 'Dulcinea';
  const lines = [`*CATÁLOGO DEL DÍA — ${name}*`];
  if (business.tagline) lines.push(`_${business.tagline}_`);
  lines.push('');

  const byCategory = new Map<string, Product[]>();
  for (const prod of products) {
    const list = byCategory.get(prod.category) ?? [];
    list.push(prod);
    byCategory.set(prod.category, list);
  }

  for (const [category, items] of byCategory) {
    lines.push(`*${category}*`);
    for (const p of items) {
      lines.push(`• ${p.name} — *${formatCurrency(p.sellingPrice, business.currencySymbol)}*`);
    }
    lines.push('');
  }

  if (business.whatsapp || business.phone) {
    lines.push(`Pedidos por WhatsApp: ${business.whatsapp || business.phone}`);
  }
  return lines.join('\n').trim();
}

export function buildStorefrontCatalogJson(products: Product[], business: BusinessProfile) {
  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    business: {
      name: business.businessName || 'Dulcinea',
      tagline: business.tagline,
      whatsapp: business.whatsapp || business.phone,
      currencyCode: business.currencyCode,
      currencySymbol: business.currencySymbol,
    },
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      description: p.description ?? '',
      price: p.sellingPrice,
      yieldUnitName: p.yieldUnitName,
      imageUrl: p.imageUrl ?? null,
    })),
  };
}
