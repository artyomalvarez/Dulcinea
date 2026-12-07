import { useCallback, useState } from 'react';
import { isOk } from '../../../../domain/Result';
import { Result } from '../../../../domain/Result';
import { DomainError, BusinessRuleError } from '../../../../domain/errors';

export interface AsyncState<Output> {
  data: Output | undefined;
  error: DomainError | undefined;
  loading: boolean;
}

/**
 * Hook genérico que ejecuta un caso de uso y expone estado de carga,
 * error y dato. Los casos de uso son asíncronos y devuelven Result.
 */
export function useUseCase<Input, Output>(
  uc: { execute(input: Input): Promise<Result<Output, DomainError>> }
): AsyncState<Output> & {
  execute: (input: Input) => Promise<Result<Output, DomainError>>;
  reset: () => void;
} {
  const [state, setState] = useState<AsyncState<Output>>({
    data: undefined,
    error: undefined,
    loading: false,
  });

  const execute = useCallback(
    async (input: Input): Promise<Result<Output, DomainError>> => {
      setState({ data: undefined, error: undefined, loading: true });
      try {
        const result = await uc.execute(input);
        if (isOk(result)) {
          setState({ data: result.value, error: undefined, loading: false });
        } else {
          setState({ data: undefined, error: result.error, loading: false });
        }
        return result;
      } catch (e) {
        const err =
          e instanceof Error
            ? new BusinessRuleError('UNEXPECTED', e.message)
            : new BusinessRuleError('UNEXPECTED', String(e));
        setState({ data: undefined, error: err, loading: false });
        return { ok: false, error: err } as const;
      }
    },
    [uc]
  );

  const reset = useCallback(
    () => setState({ data: undefined, error: undefined, loading: false }),
    []
  );

  return { ...state, execute, reset };
}
