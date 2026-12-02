import { RecipeIngredient } from '../../entities';

export interface ScaledIngredientItem {
  ingredientId: string;
  name: string;
  originalQuantity: number;
  scaledQuantity: number;
  unit: string;
  calculatedCost?: number;
  scaledCost?: number;
  isEgg?: boolean;
  eggWeightEquivalentGrams?: number;
}

export interface BakerPercentageItem {
  name: string;
  weightGrams: number;
  percentage: number;
  isFlour: boolean;
  category?: 'harina' | 'liquido' | 'sal' | 'levadura' | 'grasa' | 'azucar' | 'otro';
}

export interface BakerFormulaSummary {
  flourTotalWeightGrams: number;
  totalDoughWeightGrams: number;
  totalPercentage: number;
  hydrationPercent: number;
  saltPercent: number;
  fatPercent: number;
  sugarPercent: number;
  items: BakerPercentageItem[];
}

export interface BakingYieldResult {
  rawDoughWeightGrams: number;
  bakeLossPercent: number;
  bakedWeightGrams: number;
  portionWeightGrams: number;
  realPortions: number;
  wasteGrams: number;
}

// Densities in grams for 1 cup (240ml), 1 tablespoon (15ml), 1 teaspoon (5ml)
export const INGREDIENT_DENSITIES: Record<string, { cup: number; tbsp: number; tsp: number }> = {
  harina: { cup: 120, tbsp: 8, tsp: 2.6 },
  harina_fuerza: { cup: 125, tbsp: 8.5, tsp: 2.8 },
  azucar: { cup: 200, tbsp: 12.5, tsp: 4.2 },
  azucar_glass: { cup: 120, tbsp: 7.5, tsp: 2.5 },
  mantequilla: { cup: 225, tbsp: 14, tsp: 4.7 },
  agua_leche: { cup: 240, tbsp: 15, tsp: 5 },
  aceite: { cup: 218, tbsp: 13.6, tsp: 4.5 },
  cacao: { cup: 100, tbsp: 6.2, tsp: 2 },
  sal: { cup: 280, tbsp: 18, tsp: 6 },
  levadura_seca: { cup: 150, tbsp: 10, tsp: 3.5 },
  polvo_hornear: { cup: 190, tbsp: 12, tsp: 4 },
};

export class BakerMathService {
  /**
   * 1. Factor de Conversión
   * Factor = cantidad deseada ÷ cantidad original de la receta
   */
  static calculateFactor(originalYield: number, targetYield: number): number {
    if (originalYield <= 0) return 1;
    const factor = targetYield / originalYield;
    // Round to 3 decimal places for precision without floating point noise
    return Math.round(factor * 1000) / 1000;
  }

  /**
   * Escalar lista de ingredientes multiplicando cada uno por el factor
   */
  static scaleIngredients(
    ingredients: RecipeIngredient[],
    factor: number
  ): ScaledIngredientItem[] {
    const f = factor > 0 ? factor : 1;

    return ingredients.map((ing) => {
      const isEgg =
        ing.recipeUnit === 'pza' ||
        ing.recipeUnit === 'docena' ||
        ing.name.toLowerCase().includes('huevo');

      const scaledQty = Math.round(ing.quantity * f * 100) / 100;
      const originalCost = ing.calculatedCost || 0;
      const scaledCost = Math.round(originalCost * f * 100) / 100;

      // 1 egg (talla M) is approximately 50g without shell
      const eggWeightEquivalent = isEgg ? Math.round(scaledQty * 50) : undefined;

      return {
        ingredientId: ing.ingredientId,
        name: ing.name,
        originalQuantity: ing.quantity,
        scaledQuantity: scaledQty,
        unit: ing.recipeUnit,
        calculatedCost: originalCost,
        scaledCost,
        isEgg,
        eggWeightEquivalentGrams: eggWeightEquivalent,
      };
    });
  }

  /**
   * 2. Porcentaje de Panadero
   * La harina siempre es 100%. Los demás ingredientes se calculan: (peso / peso_harina) * 100
   */
  static calculateBakersFormula(
    ingredients: { name: string; quantityGrams: number }[]
  ): BakerFormulaSummary {
    // Detect flour ingredients
    const isFlourName = (name: string) => {
      const n = name.toLowerCase();
      return (
        n.includes('harina') ||
        n.includes('semola') ||
        n.includes('sémola') ||
        n.includes('almidon') ||
        n.includes('almidón') ||
        n.includes('fécula') ||
        n.includes('fecula')
      );
    };

    const isLiquidName = (name: string) => {
      const n = name.toLowerCase();
      return (
        n.includes('agua') ||
        n.includes('leche') ||
        n.includes('suero') ||
        n.includes('cerveza') ||
        n.includes('jugo')
      );
    };

    const isSaltName = (name: string) => name.toLowerCase().includes('sal');
    const isYeastName = (name: string) => {
      const n = name.toLowerCase();
      return n.includes('levadura') || n.includes('masa madre') || n.includes('prefermento');
    };
    const isFatName = (name: string) => {
      const n = name.toLowerCase();
      return n.includes('mantequilla') || n.includes('aceite') || n.includes('manteca') || n.includes('grasa');
    };
    const isSugarName = (name: string) => {
      const n = name.toLowerCase();
      return n.includes('azúcar') || n.includes('azucar') || n.includes('miel') || n.includes('panela') || n.includes('sirope');
    };

    let totalFlourWeight = 0;
    ingredients.forEach((ing) => {
      if (isFlourName(ing.name)) {
        totalFlourWeight += ing.quantityGrams;
      }
    });

    // Fallback if no flour explicitly named: treat first ingredient as 100% base
    if (totalFlourWeight <= 0 && ingredients.length > 0 && ingredients[0]) {
      totalFlourWeight = ingredients[0].quantityGrams > 0 ? ingredients[0].quantityGrams : 100;
    }

    let totalDoughWeight = 0;
    let totalWaterWeight = 0;
    let totalSaltWeight = 0;
    let totalFatWeight = 0;
    let totalSugarWeight = 0;

    const items: BakerPercentageItem[] = ingredients.map((ing) => {
      const isFlour = isFlourName(ing.name) || (totalFlourWeight === ing.quantityGrams && ingredients.indexOf(ing) === 0);
      const pct = totalFlourWeight > 0 ? (ing.quantityGrams / totalFlourWeight) * 100 : 0;
      const roundedPct = Math.round(pct * 10) / 10;

      totalDoughWeight += ing.quantityGrams;

      let category: BakerPercentageItem['category'] = 'otro';
      if (isFlour) {
        category = 'harina';
      } else if (isLiquidName(ing.name)) {
        category = 'liquido';
        totalWaterWeight += ing.quantityGrams;
      } else if (isSaltName(ing.name)) {
        category = 'sal';
        totalSaltWeight += ing.quantityGrams;
      } else if (isYeastName(ing.name)) {
        category = 'levadura';
      } else if (isFatName(ing.name)) {
        category = 'grasa';
        totalFatWeight += ing.quantityGrams;
      } else if (isSugarName(ing.name)) {
        category = 'azucar';
        totalSugarWeight += ing.quantityGrams;
      }

      return {
        name: ing.name,
        weightGrams: ing.quantityGrams,
        percentage: roundedPct,
        isFlour,
        category,
      };
    });

    const totalPercentage = items.reduce((acc, it) => acc + it.percentage, 0);

    return {
      flourTotalWeightGrams: totalFlourWeight,
      totalDoughWeightGrams: totalDoughWeight,
      totalPercentage: Math.round(totalPercentage * 10) / 10,
      hydrationPercent: totalFlourWeight > 0 ? Math.round((totalWaterWeight / totalFlourWeight) * 1000) / 10 : 0,
      saltPercent: totalFlourWeight > 0 ? Math.round((totalSaltWeight / totalFlourWeight) * 1000) / 10 : 0,
      fatPercent: totalFlourWeight > 0 ? Math.round((totalFatWeight / totalFlourWeight) * 1000) / 10 : 0,
      sugarPercent: totalFlourWeight > 0 ? Math.round((totalSugarWeight / totalFlourWeight) * 1000) / 10 : 0,
      items,
    };
  }

  /**
   * Escalar fórmula panadera dado un nuevo peso de Harina
   * Ingrediente = (Harina_Nueva * Porcentaje) / 100
   */
  static scaleByFlourWeight(
    items: { name: string; percentage: number }[],
    newFlourGrams: number
  ): { name: string; weightGrams: number; percentage: number }[] {
    return items.map((it) => {
      const weight = Math.round((newFlourGrams * it.percentage) / 100);
      return {
        name: it.name,
        percentage: it.percentage,
        weightGrams: weight,
      };
    });
  }

  /**
   * Escalar fórmula panadera dado un Peso Total Deseado de Masa
   * Harina_Total = Peso_Total_Deseado / (Suma_Porcentajes / 100)
   */
  static scaleByTotalDoughWeight(
    items: { name: string; percentage: number }[],
    desiredTotalDoughGrams: number
  ): { flourGrams: number; items: { name: string; weightGrams: number; percentage: number }[] } {
    const sumPercentage = items.reduce((acc, it) => acc + it.percentage, 0);
    if (sumPercentage <= 0) return { flourGrams: 0, items: [] };

    const flourGrams = Math.round(desiredTotalDoughGrams / (sumPercentage / 100));
    const scaledItems = this.scaleByFlourWeight(items, flourGrams);

    return {
      flourGrams,
      items: scaledItems,
    };
  }

  /**
   * 3. Conversión de Unidades de Volumen a Gramos
   */
  static convertToGrams(
    amount: number,
    unit: 'taza' | 'cda' | 'cdta' | 'oz' | 'lb' | 'kg' | 'g',
    ingredientKey = 'harina'
  ): number {
    if (amount <= 0) return 0;

    if (unit === 'g') return amount;
    if (unit === 'kg') return amount * 1000;
    if (unit === 'oz') return Math.round(amount * 28.3495 * 10) / 10;
    if (unit === 'lb') return Math.round(amount * 453.592);

    const key = ingredientKey.toLowerCase();
    const defaultDensity = { cup: 120, tbsp: 8, tsp: 2.6 };
    let density = defaultDensity;

    for (const [k, v] of Object.entries(INGREDIENT_DENSITIES)) {
      if (key.includes(k) && v) {
        density = v;
        break;
      }
    }

    if (unit === 'taza') return Math.round(amount * density.cup);
    if (unit === 'cda') return Math.round(amount * density.tbsp);
    if (unit === 'cdta') return Math.round(amount * density.tsp);

    return amount;
  }

  /**
   * 4. Cálculo de Rendimiento Real & Merma de Cocción
   * Peso final = peso crudo * (1 - % merma)
   * Rendimiento real = peso final / peso porción
   */
  static calculateBakingYield(
    rawDoughWeightGrams: number,
    bakeLossPercent: number,
    portionWeightGrams: number
  ): BakingYieldResult {
    const lossPct = Math.max(0, Math.min(100, bakeLossPercent));
    const wasteGrams = Math.round(rawDoughWeightGrams * (lossPct / 100));
    const bakedWeight = Math.max(0, rawDoughWeightGrams - wasteGrams);
    const pWeight = portionWeightGrams > 0 ? portionWeightGrams : 50;
    const realPortions = Math.floor(bakedWeight / pWeight);

    return {
      rawDoughWeightGrams,
      bakeLossPercent: lossPct,
      bakedWeightGrams: bakedWeight,
      portionWeightGrams: pWeight,
      realPortions,
      wasteGrams,
    };
  }

  /**
   * 5. Alertas Técnicas de Panadería y Horno
   */
  static getBakingAlerts(params: {
    factor?: number;
    hydrationPercent?: number;
    saltPercent?: number;
    realPortions?: number;
    trayCapacity?: number; // e.g. 15 panes por bandeja
  }): { type: 'info' | 'warning' | 'success'; message: string }[] {
    const alerts: { type: 'info' | 'warning' | 'success'; message: string }[] = [];

    if (params.factor && params.factor >= 3) {
      alerts.push({
        type: 'warning',
        message: `El factor de escalado (${params.factor}x) es grande. Si usas levadura fresca o polvo de hornear, reduce entre 5% y 10% el impulsor para evitar sobrefermentación.`,
      });
    }

    if (params.hydrationPercent !== undefined) {
      if (params.hydrationPercent > 75) {
        alerts.push({
          type: 'info',
          message: `Hidratación alta (${params.hydrationPercent}%): Requiere harina de gran fuerza (W300+) y técnica de autólisis o pliegues en bloque.`,
        });
      } else if (params.hydrationPercent < 55) {
        alerts.push({
          type: 'info',
          message: `Masa dura o poco hidratada (${params.hydrationPercent}%): Ideal para galletería, pasta hojaldrada o panes sobados.`,
        });
      }
    }

    if (params.saltPercent !== undefined) {
      if (params.saltPercent < 1.5) {
        alerts.push({
          type: 'warning',
          message: `Sal baja (${params.saltPercent}%): La masa puede fermentar demasiado rápido y el pan perderá fuerza en corteza.`,
        });
      } else if (params.saltPercent > 2.5) {
        alerts.push({
          type: 'warning',
          message: `Sal alta (${params.saltPercent}%): Puede frenar excesivamente la actividad de la levadura.`,
        });
      }
    }

    if (params.realPortions && params.trayCapacity) {
      const trays = Math.ceil(params.realPortions / params.trayCapacity);
      alerts.push({
        type: 'info',
        message: `Capacidad de horno: Necesitarás ${trays} bandeja(s) de ${params.trayCapacity} unidades para hornear esta tanda.`,
      });
    }

    return alerts;
  }
}
