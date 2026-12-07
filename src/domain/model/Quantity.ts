/**
 * Cantidad con unidad. Value object usado en recetas, lotes y movimientos.
 */
import { UnitOfMeasure, convertToBaseUnit } from './UnitOfMeasure';

export class Quantity {
  readonly amount: number;
  readonly unit: UnitOfMeasure;

  constructor(amount: number, unit: UnitOfMeasure) {
    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error(`Cantidad inválida: ${amount}`);
    }
    this.amount = amount;
    this.unit = unit;
  }

  /** Convierte a otra unidad compatible. Devuelve 0 si son incompatibles. */
  to(targetUnit: UnitOfMeasure): number {
    if (this.unit === targetUnit) return this.amount;
    const fromBase = convertToBaseUnit(this.amount, this.unit);
    const toBase = convertToBaseUnit(1, targetUnit);
    if (toBase.baseValue <= 0) return 0;
    if (fromBase.baseType !== toBase.baseType) return 0;
    return fromBase.baseValue / toBase.baseValue;
  }

  equals(other: Quantity): boolean {
    return this.unit === other.unit && this.amount === other.amount;
  }
}
