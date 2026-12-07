import { describe, it, expect } from 'vitest';
import { BakerMathService } from '../BakerMathService';
import { RecipeIngredient } from '../../model';

describe('BakerMathService (dominio)', () => {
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
      expect(scaled[2]?.eggWeightEquivalentGrams).toBe(250);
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

      expect(result.items.find((i) => i.name.includes('Harina'))?.percentage).toBe(100);
      expect(result.items.find((i) => i.name.includes('Agua'))?.percentage).toBe(65);
      expect(result.items.find((i) => i.name.includes('Sal'))?.percentage).toBe(2);
      expect(result.items.find((i) => i.name.includes('Levadura'))?.percentage).toBe(1);
    });
  });

  describe('Rendimiento y Merma', () => {
    it('calcula el rendimiento real de horneado', () => {
      const result = BakerMathService.calculateBakingYield(1000, 20, 50);
      expect(result.bakedWeightGrams).toBe(800);
      expect(result.realPortions).toBe(16);
      expect(result.wasteGrams).toBe(200);
    });
  });
});
