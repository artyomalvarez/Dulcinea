import type { ShoppingListItem } from './StockService';
import { formatCurrency } from './formatters';

/**
 * Construye el texto y enlace `api.whatsapp.com` para pedir ingredientes faltantes al proveedor.
 */
export function buildSupplierWhatsAppMessage(
  items: ShoppingListItem[],
  businessName: string,
  currencySymbol: string,
  totalEstimatedCost: number
): string {
  let text = `*LISTA DE COMPRAS - ${businessName || 'Dulcinea'}*\n\n`;
  items.forEach((item, idx) => {
    text += `${idx + 1}. *${item.ingredient.name}* -> ${item.packagesNeeded} paq. (${item.ingredient.purchasePackageUnit})\n`;
  });
  text += `\n*Presupuesto total estimado:* ${formatCurrency(totalEstimatedCost, currencySymbol)}`;
  return text;
}

export function buildSupplierWhatsAppUrl(
  items: ShoppingListItem[],
  businessName: string,
  currencySymbol: string,
  totalEstimatedCost: number
): string {
  const text = buildSupplierWhatsAppMessage(items, businessName, currencySymbol, totalEstimatedCost);
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
}
