import { useUseCase } from './useUseCase';
import { getUseCases } from '../../../../app/composition';
import type { RegisterWasteInput, RegisterWasteOutput } from '../../../../application/use-cases/RegisterWaste';

export function useRegisterWaste() {
  const uc = getUseCases().registerWaste;
  const { data, error, loading, execute, reset } = useUseCase<RegisterWasteInput, RegisterWasteOutput>(uc);
  return {
    waste: data?.waste,
    error,
    loading,
    registerWaste: execute,
    reset,
  };
}
