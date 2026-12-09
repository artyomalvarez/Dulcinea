import { differenceInCalendarDays, isValid, parseISO } from 'date-fns';
import type { Ingredient, Sale } from '../../entities';

const TAG_REGEX = (label: string) => new RegExp(`\\[${label}:\\s*(\\d{4}-\\d{2}-\\d{2})\\]`, 'i');

export function extractTagDate(notes: string | undefined, label: string): string | undefined {
  if (!notes) return undefined;
  const match = notes.match(TAG_REGEX(label));
  return match?.[1];
}

export function stripTag(notes: string | undefined, label: string): string {
  if (!notes) return '';
  return notes
    .replace(new RegExp(`\\s*\\[${label}:\\s*\\d{4}-\\d{2}-\\d{2}\\]\\s*`, 'gi'), ' ')
    .trim();
}

export function upsertTagDate(
  notes: string | undefined,
  label: string,
  dateValue: string | undefined
): string {
  const clean = stripTag(notes, label);
  const trimmedDate = dateValue?.trim();
  if (!trimmedDate) return clean;
  const tag = `[${label}: ${trimmedDate}]`;
  return clean ? `${clean} ${tag}` : tag;
}

export function getIngredientExpirationDate(ingredient: Ingredient): string | undefined {
  return ingredient.expirationDate || extractTagDate(ingredient.notes, 'Vence');
}

export type ExpirationStatus = 'expired' | 'expiring_soon' | 'ok' | 'none';

export function getExpirationAlert(
  ingredient: Ingredient,
  referenceDate: Date = new Date()
): { status: ExpirationStatus; daysLeft: number | null; date: string | null } {
  const date = getIngredientExpirationDate(ingredient);
  if (!date) return { status: 'none', daysLeft: null, date: null };
  const parsed = parseISO(date);
  if (!isValid(parsed)) return { status: 'none', daysLeft: null, date: null };
  const daysLeft = differenceInCalendarDays(parsed, referenceDate);
  if (daysLeft < 0) return { status: 'expired', daysLeft, date };
  if (daysLeft <= 7) return { status: 'expiring_soon', daysLeft, date };
  return { status: 'ok', daysLeft, date };
}

export function getSaleDeliveryDate(sale: Sale): string | undefined {
  return sale.deliveryDate || extractTagDate(sale.notes, 'Entrega');
}
