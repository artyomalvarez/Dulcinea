import { BusinessRuleError } from '../../../domain/errors';

function throwHttp(): never {
  throw new BusinessRuleError(
    'HTTP_ADAPTER_PENDING',
    'Adaptador HTTP no implementado aún (fase 7). Usa VITE_DATA_SOURCE=local.'
  );
}

/**
 * Proxy cuyo cualquier método lanza un error claro hasta que se implemente
 * el adaptador HTTP correspondiente. Permite cambiar VITE_DATA_SOURCE=http
 * sin que la aplicación peté al cargar; solo falla la operación pendiente.
 */
export function notImplementedRepository<T>(): T {
  return new Proxy(
    {},
    {
      get: () => () => {
        throwHttp();
      },
    }
  ) as unknown as T;
}
