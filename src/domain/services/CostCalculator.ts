import {
  Product,
  RecipeIngredient,
  UnitOfMeasure,
} from '../model';

export interface BaseUnitConversion {
  readonly baseValue: number;
  readonly baseType: 'mass' | 'volume' | 'count';
}

/**
 * Unidad base estándar:
 * Peso -> gramos ('g') | Volumen -> mililitros ('ml') | Conteo -> piezas ('pza')
 */
export function convertToBaseUnit(quantity: number, unit: UnitOfMeasure): BaseUnitConversion {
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

/**
 * Calcula el costo exacto de un ingrediente de receta basado en su paquete de compra.
 */
export function calculateIngredientRecipeCost(
  recipeQty: number,
  recipeUnit: UnitOfMeasure,
  purchasePackageQty: number,
  purchasePackageUnit: UnitOfMeasure,
  purchaseCost: number
): number {
  if (purchaseCost <= 0 || purchasePackageQty <= 0 || recipeQty <= 0) return 0;

  const pkgBase = convertToBaseUnit(purchasePackageQty, purchasePackageUnit);
  const recBase = convertToBaseUnit(recipeQty, recipeUnit);

  if (pkgBase.baseValue <= 0) return 0;

  const costPerBaseUnit = purchaseCost / pkgBase.baseValue;
  const totalCost = recBase.baseValue * costPerBaseUnit;

  return Math.round(totalCost * 100) / 100;
}

/**
 * Calcula la suma de ingredientes de receta + otros costos directos por lote.
 */
export function calculateBatchCost(
  ingredients: Pick<RecipeIngredient, 'calculatedCost'>[],
  otherDirectCosts: number = 0
): number {
  const ingredientsSum = ingredients.reduce((acc, item) => acc + (item.calculatedCost || 0), 0);
  return Math.round((ingredientsSum + Number(otherDirectCosts || 0)) * 100) / 100;
}

/**
 * Calcula el costo unitario dado el costo total del lote y el rendimiento.
 */
export function calculateCostPerUnit(totalBatchCost: number, batchYieldUnits: number): number {
  const safeYield = Number(batchYieldUnits) > 0 ? Number(batchYieldUnits) : 1;
  return Math.round((totalBatchCost / safeYield) * 100) / 100;
}

/**
 * Calcula la ganancia por unidad (sellingPrice - costPerUnit).
 */
export function calculateProfitPerUnit(sellingPrice: number, costPerUnit: number): number {
  return Math.round((sellingPrice - costPerUnit) * 100) / 100;
}

/**
 * Calcula el margen bruto de ganancia porcentual: ((sellingPrice - costPerUnit) / sellingPrice) * 100
 */
export function calculateMargin(sellingPrice: number, costPerUnit: number): number {
  if (sellingPrice <= 0) return 0;
  const profit = sellingPrice - costPerUnit;
  return Math.round(((profit / sellingPrice) * 100) * 10) / 10;
}

/**
 * Calcula el porcentaje de markup sobre el costo: ((sellingPrice - costPerUnit) / costPerUnit) * 100
 */
export function calculateMarkup(sellingPrice: number, costPerUnit: number): number {
  if (costPerUnit <= 0) return 0;
  const profit = sellingPrice - costPerUnit;
  return Math.round(((profit / costPerUnit) * 100) * 10) / 10;
}

/**
 * Calcula el precio de venta sugerido dado el costo unitario y el margen deseado.
 */
export function calculateSuggestedPrice(costPerUnit: number, targetMarginPercent: number): number {
  if (costPerUnit <= 0) return 0;
  if (targetMarginPercent > 0 && targetMarginPercent < 100) {
    return Math.round((costPerUnit / (1 - targetMarginPercent / 100)) * 100) / 100;
  }
  return Math.round(costPerUnit * 1.5 * 100) / 100;
}

/**
 * Calcula las unidades de equilibrio necesarias para recuperar la inversión de insumos del lote.
 */
export function calculateBreakevenUnits(totalBatchCost: number, sellingPrice: number): number {
  if (sellingPrice <= 0 || totalBatchCost <= 0) return 0;
  return Math.ceil(totalBatchCost / sellingPrice);
}

export interface ProductProfitabilityMetrics {
  readonly ingredientsCostSum: number;
  readonly totalBatchCost: number;
  readonly costPerUnit: number;
  readonly profitPerUnit: number;
  readonly profitMarginPercent: number;
  readonly markupPercent: number;
  readonly totalBatchRevenue: number;
  readonly totalBatchProfit: number;
  readonly breakevenUnits: number;
  readonly suggestedPrice: number;
}

/**
 * Calcula todas las métricas de costo y rentabilidad derivadas de un Producto.
 */
export function calculateProductMetrics(
  product: Pick<
    Product,
    | 'ingredients'
    | 'otherDirectCosts'
    | 'batchYieldUnits'
    | 'sellingPrice'
    | 'suggestedMarginPercent'
  >
): ProductProfitabilityMetrics {
  const ingredientsCostSum = Math.round(
    product.ingredients.reduce((acc, item) => acc + (item.calculatedCost || 0), 0) * 100
  ) / 100;
  const totalBatchCost = calculateBatchCost(product.ingredients, product.otherDirectCosts);
  const safeYield = Number(product.batchYieldUnits) > 0 ? Number(product.batchYieldUnits) : 1;
  const costPerUnit = calculateCostPerUnit(totalBatchCost, safeYield);
  const profitPerUnit = calculateProfitPerUnit(product.sellingPrice, costPerUnit);
  const profitMarginPercent = calculateMargin(product.sellingPrice, costPerUnit);
  const markupPercent = calculateMarkup(product.sellingPrice, costPerUnit);
  const totalBatchRevenue = Math.round(product.sellingPrice * safeYield * 100) / 100;
  const totalBatchProfit = Math.round(profitPerUnit * safeYield * 100) / 100;
  const breakevenUnits = calculateBreakevenUnits(totalBatchCost, product.sellingPrice);
  const suggestedPrice = calculateSuggestedPrice(costPerUnit, product.suggestedMarginPercent || 50);

  return {
    ingredientsCostSum,
    totalBatchCost,
    costPerUnit,
    profitPerUnit,
    profitMarginPercent,
    markupPercent,
    totalBatchRevenue,
    totalBatchProfit,
    breakevenUnits,
    suggestedPrice,
  };
}

export interface LossMetrics {
  readonly directCostLost: number;
  readonly potentialRevenueLost: number;
  readonly potentialProfitLost: number;
  readonly originalBatchProfit: number;
  readonly adjustedBatchProfit: number;
  readonly originalMarginPercent: number;
  readonly adjustedMarginPercent: number;
  readonly unitsToRecoverLoss: number;
}

/**
 * Calcula el daño financiero, la caída de margen y los requisitos de recuperación
 * para productos perdidos o dañados.
 */
export function calculateLossMetrics(
  product: Pick<
    Product,
    'sellingPrice' | 'batchYieldUnits' | 'ingredients' | 'otherDirectCosts'
  > & {
    readonly suggestedMarginPercent?: number;
  },
  damagedUnits: number
): LossMetrics {
  const metrics = calculateProductMetrics({
    ...product,
    suggestedMarginPercent: product.suggestedMarginPercent ?? 50,
  });
  const safeYield = Number(product.batchYieldUnits) > 0 ? Number(product.batchYieldUnits) : 1;
  const safeDamaged = Math.max(0, Math.min(damagedUnits, safeYield));

  const directCostLost = Math.round(metrics.costPerUnit * safeDamaged * 100) / 100;
  const potentialRevenueLost = Math.round(product.sellingPrice * safeDamaged * 100) / 100;
  const potentialProfitLost = Math.round(metrics.profitPerUnit * safeDamaged * 100) / 100;

  const validUnits = Math.max(0, safeYield - safeDamaged);
  const actualRevenue = Math.round(validUnits * product.sellingPrice * 100) / 100;
  const adjustedBatchProfit = Math.round((actualRevenue - metrics.totalBatchCost) * 100) / 100;

  const originalMarginPercent = metrics.profitMarginPercent;
  const adjustedMarginPercent =
    actualRevenue > 0
      ? Math.round(((adjustedBatchProfit / actualRevenue) * 100) * 10) / 10
      : -100;

  const unitsToRecoverLoss =
    metrics.profitPerUnit > 0 ? Math.ceil(directCostLost / metrics.profitPerUnit) : 0;

  return {
    directCostLost,
    potentialRevenueLost,
    potentialProfitLost,
    originalBatchProfit: metrics.totalBatchProfit,
    adjustedBatchProfit,
    originalMarginPercent,
    adjustedMarginPercent,
    unitsToRecoverLoss,
  };
}

export const CostCalculator = {
  convertToBaseUnit,
  calculateIngredientRecipeCost,
  calculateBatchCost,
  calculateCostPerUnit,
  calculateProfitPerUnit,
  calculateMargin,
  calculateMarkup,
  calculateSuggestedPrice,
  calculateBreakevenUnits,
  calculateProductMetrics,
  calculateLossMetrics,
};
