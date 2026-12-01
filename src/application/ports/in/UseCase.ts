import { Result } from '../../../domain/Result';
import { DomainError } from '../../../domain/errors';

/**
 * Contrato de un caso de uso. execute recibe un input y devuelve un Result
 * asíncrono. Los puertos 'in' opcionales pueden extender esta interfaz por
 * caso de uso.
 */
export interface UseCase<I, O> {
  execute(input: I): Promise<Result<O, DomainError>>;
}
