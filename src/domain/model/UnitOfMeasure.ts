/**
 * Unidades de medida soportadas.
 * Masa: g, kg | Volumen: ml, l | Conteo: pza, docena | Culinario: cda, cdta
 */
export type UnitOfMeasure = 'g' | 'kg' | 'ml' | 'l' | 'pza' | 'cda' | 'cdta' | 'docena';

export type UnitDimension = 'mass' | 'volume' | 'count';

export interface UnitConversion {
  readonly baseValue: number;
  readonly baseType: UnitDimension;
}

/**
 * Unidad base para cada unidad de medida.
 * Peso -> gramos ('g') | Volumen -> mililitros ('ml') | Conteo -> piezas ('pza')
 */
export function convertToBaseUnit(quantity: number, unit: UnitOfMeasure): UnitConversion {
  switch (unit) {
    case 'kg':
      return { baseValue: quantity * 1000, baseType: 'mass' };
    case 'g':
      return { baseValue: quantity, baseType: 'mass' };
    case 'l':
      return { baseValue: quantity * 1000, baseType: 'volume' };
    case 'ml':
      return { baseValue: quantity, baseType: 'volume' };
    case 'docena':
      return { baseValue: quantity * 12, baseType: 'count' };
    case 'pza':
      return { baseValue: quantity, baseType: 'count' };
    case 'cda':
      return { baseValue: quantity * 15, baseType: 'mass' };
    case 'cdta':
      return { baseValue: quantity * 5, baseType: 'mass' };
    default:
      return { baseValue: quantity, baseType: 'count' };
  }
}
