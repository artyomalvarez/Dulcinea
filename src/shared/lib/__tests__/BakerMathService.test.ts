import { describe, it, expect } from 'vitest';
import { BakerMathService } from '../BakerMathService';
import { RecipeIngredient } from '../../../entities';

describe('BakerMathService', () => {
  describe('Factor de Conversión', () => {
    it('calcula el factor de escala correctamente (ejemplo 12 a 30 muffins)', () => {
      const factor = BakerMathService.calculateFactor(12, 30);
      expect(factor).toBe(2.5);
    });

    it('multiplica cada ingrediente por el factor de conversión', () => {
      const ingredients: RecipeIngredient[] = [
        { ingredientId: '1', name: 'Harina de Trigo', quantity: 250, recipeUnit: 'g', calculatedCost: 1000 },
        { ingredientId: '2', name: 'Azúcar Blanca', quantity: 150, recipeUnit: 'g', calculatedCost: 600 },
        { ingredientId: '3', name: 'Huevos Frescos', quantity: 2, recipeUnit: 'pza', calculatedCost: 1200 },
        { ingredientId: '4', name: 'Leche Entera', quantity: 200, recipeUnit: 'ml', calculatedCost: 800 },
        { ingredientId: '5', name: 'Polvo de hornear', quantity: 10, recipeUnit: 'g', calculatedCost: 200 },
      ];

      const scaled = BakerMathService.scaleIngredients(ingredients, 2.5);

      expect(scaled[0]?.scaledQuantity).toBe(625);
      expect(scaled[1]?.scaledQuantity).toBe(375);
      expect(scaled[2]?.scaledQuantity).toBe(5);
      expect(scaled[2]?.isEgg).toBe(true);
      expect(scaled[2]?.eggWeightEquivalentGrams).toBe(250); // 5 * 50g
      expect(scaled[3]?.scaledQuantity).toBe(500);
      expect(scaled[4]?.scaledQuantity).toBe(25);
    });
  });

  describe('Porcentaje de Panadero', () => {
    it('calcula el porcentaje de cada ingrediente tomando la harina como 100%', () => {
      const formula = [
        { name: 'Harina de Fuerza W300', quantityGrams: 500 },
        { name: 'Agua tibia', quantityGrams: 325 },
        { name: 'Sal marina', quantityGrams: 10 },
        { name: 'Levadura seca', quantityGrams: 5 },
      ];

      const result = BakerMathService.calculateBakersFormula(formula);

      expect(result.flourTotalWeightGrams).toBe(500);
      expect(result.hydrationPercent).toBe(65);
      expect(result.saltPercent).toBe(2);
      expect(result.totalDoughWeightGrams).toBe(840);

      const flourItem = result.items.find((i) => i.name.includes('Harina'));
      const waterItem = result.items.find((i) => i.name.includes('Agua'));
      const saltItem = result.items.find((i) => i.name.includes('Sal'));
      const yeastItem = result.items.find((i) => i.name.includes('Levadura'));

      expect(flourItem?.percentage).toBe(100);
      expect(waterItem?.percentage).toBe(65);
      expect(saltItem?.percentage).toBe(2);
      expect(yeastItem?.percentage).toBe(1);
    });

    it('escala la fórmula panadera cuando se fija un nuevo peso de harina (800g)', () => {
      const percentages = [
        { name: 'Harina', percentage: 100 },
        { name: 'Agua', percentage: 65 },
        { name: 'Sal', percentage: 2 },
        { name: 'Levadura', percentage: 1 },
      ];

      const scaled = BakerMathService.scaleByFlourWeight(percentages, 800);

      expect(scaled.find((s) => s.name === 'Harina')?.weightGrams).toBe(800);
      expect(scaled.find((s) => s.name === 'Agua')?.weightGrams).toBe(520);
      expect(scaled.find((s) => s.name === 'Sal')?.weightGrams).toBe(16);
      expect(scaled.find((s) => s.name === 'Levadura')?.weightGrams).toBe(8);
    });

    it('calcula la harina y los ingredientes a partir del peso de masa total deseado', () => {
      const percentages = [
        { name: 'Harina', percentage: 100 },
        { name: 'Agua', percentage: 65 },
        { name: 'Sal', percentage: 2 },
        { name: 'Levadura', percentage: 1 },
      ]; // Total 168%

      // Para una masa total de 1.344g (800g * 1.68)
      const result = BakerMathService.scaleByTotalDoughWeight(percentages, 1344);

      expect(result.flourGrams).toBe(800);
      expect(result.items.find((i) => i.name === 'Agua')?.weightGrams).toBe(520);
    });
  });

  describe('Conversión de Unidades a Gramos', () => {
    it('convierte tazas y cucharas a gramos según densidad', () => {
      expect(BakerMathService.convertToGrams(2, 'taza', 'harina')).toBe(240); // 2 * 120g
      expect(BakerMathService.convertToGrams(1, 'taza', 'azucar')).toBe(200); // 1 * 200g
      expect(BakerMathService.convertToGrams(2, 'cda', 'mantequilla')).toBe(28); // 2 * 14g
    });
  });

  describe('Rendimiento Real y Merma de Horneado', () => {
    it('calcula el peso horneado y las porciones reales (1kg masa, 10% pérdida, 50g porción)', () => {
      const result = BakerMathService.calculateBakingYield(1000, 10, 50);

      expect(result.bakedWeightGrams).toBe(900);
      expect(result.wasteGrams).toBe(100);
      expect(result.realPortions).toBe(18); // 900 / 50 = 18 porciones
    });
  });
});
