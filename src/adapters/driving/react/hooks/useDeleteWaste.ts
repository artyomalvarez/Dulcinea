import { useUseCase } from './useUseCase';
import { getUseCases } from '../../../../app/composition';
import type { DeleteWasteInput, DeleteWasteOutput } from '../../../../application/use-cases/DeleteWaste';

export function useDeleteWaste() {
  const uc = getUseCases().deleteWaste;
  const { data, error, loading, execute, reset } = useUseCase<DeleteWasteInput, DeleteWasteOutput>(uc);
  return {
    waste: data?.waste,
    error,
    loading,
    deleteWaste: execute,
    reset,
  };
}
