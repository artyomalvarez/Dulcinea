import { useUseCase } from './useUseCase';
import { getUseCases } from '../../../../app/composition';
import type { CancelBatchInput, CancelBatchOutput } from '../../../../application/use-cases/CancelBatch';

export function useCancelBatch() {
  const uc = getUseCases().cancelBatch;
  const { data, error, loading, execute, reset } = useUseCase<CancelBatchInput, CancelBatchOutput>(uc);
  return {
    batch: data?.batch,
    error,
    loading,
    cancelBatch: execute,
    reset,
  };
}
