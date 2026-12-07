import { useUseCase } from './useUseCase';
import { getUseCases } from '../../../../app/composition';
import type { RegisterSaleInput, RegisterSaleOutput } from '../../../../application/use-cases/RegisterSale';

export function useRegisterSale() {
  const uc = getUseCases().registerSale;
  const { data, error, loading, execute, reset } = useUseCase<RegisterSaleInput, RegisterSaleOutput>(uc);
  return {
    sale: data?.sale,
    error,
    loading,
    registerSale: execute,
    reset,
  };
}
