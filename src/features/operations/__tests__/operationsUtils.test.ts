import { describe, it, expect } from 'vitest';
import type { BusinessProfile, Ingredient, Product, Sale } from '../../../entities';
import { getExpirationAlert, upsertTagDate } from '../../../shared/lib';
import {
  buildDailyCashClose,
  buildDailyCloseShareText,
  buildStorefrontCatalogJson,
  buildWhatsAppCatalogText,
  extractScheduledOrders,
} from '../operationsUtils';

const sampleBusiness = {
  businessName: 'Dulcinea Pastelería',
  tagline: 'Hecho hoy',
  currencyCode: 'COP',
  currencySymbol: '$',
  whatsapp: '+57 300 000 0000',
  phone: '',
} as unknown as BusinessProfile;

describe('herramientas operativas del obrador (Bloque 5)', () => {
  it('calcula el cierre de caja agrupado por medio de pago y cuadre en efectivo', () => {
    const sales = [
      { id: '1', date: '2026-12-08', paymentMethod: 'Efectivo', totalAmount: 25000, netProfit: 12000 },
      { id: '2', date: '2026-12-08', paymentMethod: 'Transferencia', totalAmount: 40000, netProfit: 20000 },
      { id: '3', date: '2026-12-08', paymentMethod: 'Efectivo', totalAmount: 15000, netProfit: 7000 },
      { id: '4', date: '2026-12-07', paymentMethod: 'Efectivo', totalAmount: 99000, netProfit: 40000 },
    ] as unknown as Sale[];

    const summary = buildDailyCashClose(sales, '2026-12-08');
    expect(summary.salesCount).toBe(3);
    expect(summary.cashTotal).toBe(40000);
    expect(summary.transferTotal).toBe(40000);
    expect(summary.grandTotal).toBe(80000);

    const text = buildDailyCloseShareText(summary, 'Dulcinea', '$', 40000);
    expect(text).toContain('Cuadre exacto');
  });

  it('extrae y ordena encargos programados desde notas o campo deliveryDate', () => {
    const sales = [
      { id: 's1', date: '2026-12-08', notes: 'Venta mostrador' },
      { id: 's2', date: '2026-12-08', notes: upsertTagDate('Encargo', 'Entrega', '2026-12-12') },
      { id: 's3', date: '2026-12-08', deliveryDate: '2026-12-10', notes: 'Torta boda' },
    ] as unknown as Sale[];

    expect(extractScheduledOrders(sales).map((e) => e.sale.id)).toEqual(['s3', 's2']);
  });

  it('arma el catálogo WhatsApp y el JSON para Next.js storefront', () => {
    const products = [
      { id: 'p1', name: 'Brownie', category: 'Galletas', sellingPrice: 8000, yieldUnitName: 'unidad' },
    ] as unknown as Product[];

    const text = buildWhatsAppCatalogText(products, sampleBusiness);
    expect(text).toContain('Brownie');
    expect(text).toContain('Dulcinea Pastelería');

    const json = buildStorefrontCatalogJson(products, sampleBusiness);
    expect(json.schemaVersion).toBe(1);
    expect(json.products).toHaveLength(1);
  });

  it('detecta ingredientes vencidos y próximos a vencer (<= 7 días)', () => {
    const ref = new Date('2026-12-08T12:00:00');
    const expired = { id: 'i1', expirationDate: '2026-12-06' } as unknown as Ingredient;
    const soon = { id: 'i2', notes: '[Vence: 2026-12-12]' } as unknown as Ingredient;
    const fine = { id: 'i3', expirationDate: '2026-12-30' } as unknown as Ingredient;

    expect(getExpirationAlert(expired, ref).status).toBe('expired');
    expect(getExpirationAlert(soon, ref)).toMatchObject({ status: 'expiring_soon', daysLeft: 4 });
    expect(getExpirationAlert(fine, ref).status).toBe('ok');
  });
});
