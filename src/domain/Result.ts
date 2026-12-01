/**
 * Resultado tipado de una operación del dominio o un caso de uso.
 *
 * Ok  -> { ok: true,  value: T }
 * Err -> { ok: false, error: E }
 *
 * El dominio nunca lanza excepciones para flujo de control; devuelve Err.
 */
export type Ok<T> = { readonly ok: true; readonly value: T };
export type Err<E> = { readonly ok: false; readonly error: E };
export type Result<T, E> = Ok<T> | Err<E>;

export const Ok = <T>(value: T): Ok<T> => ({ ok: true, value });
export const Err = <E>(error: E): Err<E> => ({ ok: false, error });

export const isOk = <T, E>(result: Result<T, E>): result is Ok<T> => result.ok === true;
export const isErr = <T, E>(result: Result<T, E>): result is Err<E> => result.ok === false;
