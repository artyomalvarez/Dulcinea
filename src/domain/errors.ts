/**
 * Errores de dominio tipados. Cada uno lleva un código estable que la UI y
 * los adaptadores HTTP pueden mapear a mensajes y códigos de estado.
 */
export class DomainError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'DomainError';
  }
}

export class InsufficientStockError extends DomainError {
  constructor(ingredientId: string, required: number, available: number) {
    super(
      'INSUFFICIENT_STOCK',
      `Stock insuficiente para el insumo ${ingredientId}: se requieren ${required} y hay ${available}`
    );
    this.name = 'InsufficientStockError';
  }
}

export class InvalidUnitConversionError extends DomainError {
  constructor(from: string, to: string) {
    super('INVALID_UNIT_CONVERSION', `Conversión de unidad incompatible: ${from} → ${to}`);
    this.name = 'InvalidUnitConversionError';
  }
}

export class NotFoundError extends DomainError {
  constructor(entity: string, id: string) {
    super('NOT_FOUND', `${entity} no encontrado: ${id}`);
    this.name = 'NotFoundError';
  }
}

export class DuplicateError extends DomainError {
  constructor(entity: string, id: string) {
    super('DUPLICATE', `${entity} duplicado: ${id}`);
    this.name = 'DuplicateError';
  }
}

export class InvalidInputError extends DomainError {
  constructor(field: string, reason: string) {
    super('INVALID_INPUT', `Entrada inválida en "${field}": ${reason}`);
    this.name = 'InvalidInputError';
  }
}

export class BusinessRuleError extends DomainError {
  constructor(rule: string) {
    super('BUSINESS_RULE', `Regla de negocio violada: ${rule}`);
    this.name = 'BusinessRuleError';
  }
}

export class ConcurrencyError extends DomainError {
  constructor(entity: string, id: string) {
    super('CONCURRENCY', `Conflicto de concurrencia en ${entity}: ${id}`);
    this.name = 'ConcurrencyError';
  }
}
