/** Generador atómico de números de documento (lote, venta, factura). */
export interface DocumentNumberGenerator {
  nextNumber(prefix: string): Promise<number>;
}
