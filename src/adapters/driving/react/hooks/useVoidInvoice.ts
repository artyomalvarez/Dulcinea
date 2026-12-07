import { useUseCase } from './useUseCase';
import { getUseCases } from '../../../../app/composition';
import type { VoidInvoiceInput, VoidInvoiceOutput } from '../../../../application/use-cases/VoidInvoice';

export function useVoidInvoice() {
  const uc = getUseCases().voidInvoice;
  const { data, error, loading, execute, reset } = useUseCase<VoidInvoiceInput, VoidInvoiceOutput>(uc);
  return {
    invoice: data?.invoice,
    error,
    loading,
    voidInvoice: execute,
    reset,
  };
}
