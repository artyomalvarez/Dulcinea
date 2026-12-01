/**
 * Dinero con moneda. Concentra el redondeo y los decimales por moneda.
 *
 * COP = 0 decimales por defecto; cualquier otra moneda = 2 decimales.
 * Sobrescribir `currencyDecimals` para añadir monedas adicionales.
 */
export type Currency = string;

const CURRENCY_DECIMALS: Record<string, number> = {
  COP: 0,
};

export function currencyDecimals(currency: Currency): number {
  return CURRENCY_DECIMALS[currency] ?? 2;
}

export class Money {
  readonly amount: number;
  readonly currency: Currency;

  private constructor(amount: number, currency: Currency) {
    this.amount = Money.round(amount, currency);
    this.currency = currency;
  }

  static of(amount: number, currency: Currency = 'USD'): Money {
    return new Money(amount, currency);
  }

  /** Redondea a los decimales de la moneda. Default 2, COP 0. */
  static round(amount: number, currency: Currency = 'USD'): number {
    const decimals = currencyDecimals(currency);
    const factor = 10 ** decimals;
    return Math.round(amount * factor) / factor;
  }

  static zero(currency: Currency = 'USD'): Money {
    return new Money(0, currency);
  }

  add(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new Error(`No se pueden sumar monedas distintas: ${this.currency} y ${other.currency}`);
    }
    return new Money(this.amount + other.amount, this.currency);
  }

  subtract(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new Error(`No se pueden restar monedas distintas: ${this.currency} y ${other.currency}`);
    }
    return new Money(this.amount - other.amount, this.currency);
  }

  multiply(factor: number): Money {
    return new Money(this.amount * factor, this.currency);
  }

  equals(other: Money): boolean {
    return this.currency === other.currency && this.amount === other.amount;
  }

  toString(): string {
    return `${this.amount.toFixed(currencyDecimals(this.currency))} ${this.currency}`;
  }
}
