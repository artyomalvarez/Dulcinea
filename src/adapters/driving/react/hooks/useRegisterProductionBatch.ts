import { useUseCase } from './useUseCase';
import { getUseCases } from '../../../../app/composition';
import type {
  RegisterProductionBatchInput,
  RegisterProductionBatchOutput,
} from '../../../../application/use-cases/RegisterProductionBatch';

export function useRegisterProductionBatch() {
  const uc = getUseCases().registerProductionBatch;
  const { data, error, loading, execute, reset } = useUseCase<
    RegisterProductionBatchInput,
    RegisterProductionBatchOutput
  >(uc);
  return {
    batch: data?.batch,
    error,
    loading,
    registerProductionBatch: execute,
    reset,
  };
}
