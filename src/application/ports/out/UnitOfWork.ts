/**
 * Unidad de trabajo: agrupa múltiples escrituras de repositorios y el ledger
 * en una operación atómica. Si la función lanza, se revierten los cambios.
 */
export interface UnitOfWork {
  run<T>(fn: () => Promise<T>): Promise<T>;
}
