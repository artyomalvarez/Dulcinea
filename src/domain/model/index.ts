// Kernel
export type { Ok, Err, Result } from '../Result';
export { isOk, isErr } from '../Result';
export {
  DomainError,
  InsufficientStockError,
  InvalidUnitConversionError,
  NotFoundError,
  DuplicateError,
  InvalidInputError,
  BusinessRuleError,
  ConcurrencyError,
} from '../errors';
export type { Id } from './Id';
export { newId } from './Id';
export { DateOnly } from './DateOnly';
export type { Currency } from './Money';
export { Money, currencyDecimals } from './Money';
export type { UnitOfMeasure, UnitDimension, UnitConversion } from './UnitOfMeasure';
export { convertToBaseUnit } from './UnitOfMeasure';
export { Quantity } from './Quantity';

// Entidades
export type { Ingredient, IngredientCategory } from './Ingredient';
export type { Product, ProductCategory, RecipeIngredient } from './Product';
export type { ProductionBatch, BatchStatus, RecipeSnapshot } from './ProductionBatch';
export type { Sale, SaleLine, SaleAllocation, PaymentMethod, PaymentStatus } from './Sale';
export type { Invoice, InvoiceItem, InvoiceStatus } from './Invoice';
export type { WasteRecord, WasteType, WasteReason } from './WasteRecord';
export type { BusinessProfile } from './BusinessProfile';
export type { InventoryMovement, MovementType, StockBalance } from './InventoryMovement';
