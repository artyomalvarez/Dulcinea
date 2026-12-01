import { useUseCase } from './useUseCase';
import { getUseCases } from '../../../../app/composition';
import type { CancelSaleInput, CancelSaleOutput } from '../../../../application/use-cases/CancelSale';

export function useCancelSale() {
  const uc = getUseCases().cancelSale;
  const { data, error, loading, execute, reset } = useUseCase<CancelSaleInput, CancelSaleOutput>(uc);
  return {
    sale: data?.sale,
    error,
    loading,
    cancelSale: execute,
    reset,
  };
}
