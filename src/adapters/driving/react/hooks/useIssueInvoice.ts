import { useUseCase } from './useUseCase';
import { getUseCases } from '../../../../app/composition';
import type { IssueInvoiceInput, IssueInvoiceOutput } from '../../../../application/use-cases/IssueInvoice';

export function useIssueInvoice() {
  const uc = getUseCases().issueInvoice;
  const { data, error, loading, execute, reset } = useUseCase<IssueInvoiceInput, IssueInvoiceOutput>(uc);
  return {
    invoice: data?.invoice,
    error,
    loading,
    issueInvoice: execute,
    reset,
  };
}
