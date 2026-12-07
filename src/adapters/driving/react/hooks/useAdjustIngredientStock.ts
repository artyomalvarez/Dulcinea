import { useUseCase } from './useUseCase';
import { getUseCases } from '../../../../app/composition';
import type {
  AdjustIngredientStockInput,
  AdjustIngredientStockOutput,
} from '../../../../application/use-cases/AdjustIngredientStock';

export function useAdjustIngredientStock() {
  const uc = getUseCases().adjustIngredientStock;
  const { data, error, loading, execute, reset } = useUseCase<
    AdjustIngredientStockInput,
    AdjustIngredientStockOutput
  >(uc);
  return {
    ingredient: data?.ingredient,
    error,
    loading,
    adjustIngredientStock: execute,
    reset,
  };
}
